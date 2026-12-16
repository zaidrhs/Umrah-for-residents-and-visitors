#!/usr/bin/env bash
set -euo pipefail

AWS_REGION="${AWS_REGION:-eu-north-1}"
INSTANCE_NAME="${INSTANCE_NAME:-umrah-production-server}"
INSTANCE_TYPE="${INSTANCE_TYPE:-t3.medium}"
ROOT_VOLUME_SIZE="${ROOT_VOLUME_SIZE:-30}"
KEY_NAME="${KEY_NAME:-umrah-server-key}"
SECURITY_GROUP_NAME="${SECURITY_GROUP_NAME:-umrah-production-sg}"
SSH_CIDR="${SSH_CIDR:-156.214.204.166/32}"
ALLOCATE_EIP="${ALLOCATE_EIP:-no}"
DB_NAME="${DB_NAME:-umrah_app}"
DB_USER="${DB_USER:-umrah_app}"
WORK_DIR="${WORK_DIR:-$HOME/umrah-infrastructure}"

mkdir -p "$WORK_DIR"
cd "$WORK_DIR"

echo "== Umrah AWS + Ubuntu setup ==" 
echo "Checking AWS CLI and identity..."
aws --version
aws sts get-caller-identity

aws configure set region "$AWS_REGION"
export AWS_REGION

if ! aws ec2 describe-instance-types --instance-types "$INSTANCE_TYPE" >/dev/null 2>&1; then
  echo "FAIL: $INSTANCE_TYPE is unavailable in $AWS_REGION."
  exit 1
fi

echo "Checking for existing instance..."
INSTANCE_ID="$(aws ec2 describe-instances \
  --filters "Name=tag:Name,Values=$INSTANCE_NAME" "Name=instance-state-name,Values=pending,running,stopping,stopped" \
  --query 'Reservations[].Instances[].InstanceId' \
  --output text | awk '{print $1}')"

if [[ -n "$INSTANCE_ID" && "$INSTANCE_ID" != "None" ]]; then
  echo "Existing instance found: $INSTANCE_ID"
else
  echo "Checking key pair..."
  if aws ec2 describe-key-pairs --key-names "$KEY_NAME" >/dev/null 2>&1; then
    if [[ ! -f "$WORK_DIR/$KEY_NAME.pem" ]]; then
      echo "BLOCKED: $KEY_NAME exists but its private PEM is unavailable in this CloudShell."
      exit 2
    fi
  else
    aws ec2 create-key-pair \
      --key-name "$KEY_NAME" \
      --query 'KeyMaterial' \
      --output text > "$WORK_DIR/$KEY_NAME.pem"
    chmod 400 "$WORK_DIR/$KEY_NAME.pem"
  fi

  VPC_ID="$(aws ec2 describe-vpcs \
    --filters 'Name=isDefault,Values=true' \
    --query 'Vpcs[0].VpcId' \
    --output text)"
  if [[ -z "$VPC_ID" || "$VPC_ID" == "None" ]]; then
    echo "FAIL: No default VPC found."
    exit 1
  fi

  SUBNET_ID="$(aws ec2 describe-subnets \
    --filters "Name=vpc-id,Values=$VPC_ID" "Name=map-public-ip-on-launch,Values=true" \
    --query 'Subnets[0].SubnetId' \
    --output text)"
  if [[ -z "$SUBNET_ID" || "$SUBNET_ID" == "None" ]]; then
    SUBNET_ID="$(aws ec2 describe-subnets \
      --filters "Name=vpc-id,Values=$VPC_ID" \
      --query 'Subnets[0].SubnetId' \
      --output text)"
  fi

  SG_ID="$(aws ec2 describe-security-groups \
    --filters "Name=vpc-id,Values=$VPC_ID" "Name=group-name,Values=$SECURITY_GROUP_NAME" \
    --query 'SecurityGroups[0].GroupId' \
    --output text)"
  if [[ -z "$SG_ID" || "$SG_ID" == "None" ]]; then
    SG_ID="$(aws ec2 create-security-group \
      --group-name "$SECURITY_GROUP_NAME" \
      --description "Umrah app production security group" \
      --vpc-id "$VPC_ID" \
      --query 'GroupId' \
      --output text)"

    aws ec2 authorize-security-group-ingress \
      --group-id "$SG_ID" \
      --ip-permissions "[
        {\"IpProtocol\":\"tcp\",\"FromPort\":22,\"ToPort\":22,\"IpRanges\":[{\"CidrIp\":\"$SSH_CIDR\",\"Description\":\"SSH user IP only\"}]},
        {\"IpProtocol\":\"tcp\",\"FromPort\":80,\"ToPort\":80,\"IpRanges\":[{\"CidrIp\":\"0.0.0.0/0\",\"Description\":\"HTTP\"}]},
        {\"IpProtocol\":\"tcp\",\"FromPort\":443,\"ToPort\":443,\"IpRanges\":[{\"CidrIp\":\"0.0.0.0/0\",\"Description\":\"HTTPS\"}]}
      ]"
  fi

  AMI_ID="$(aws ec2 describe-images \
    --owners 099720109477 \
    --filters 'Name=name,Values=ubuntu/images/hvm-ssd-gp3/ubuntu-noble-24.04-amd64-server-*' 'Name=state,Values=available' \
    --query 'sort_by(Images,&CreationDate)[-1].ImageId' \
    --output text)"

  if [[ -z "$AMI_ID" || "$AMI_ID" == "None" ]]; then
    echo "FAIL: Official Ubuntu 24.04 AMI not found."
    exit 1
  fi

  echo "Creating EC2 instance..."
  INSTANCE_ID="$(aws ec2 run-instances \
    --image-id "$AMI_ID" \
    --instance-type "$INSTANCE_TYPE" \
    --key-name "$KEY_NAME" \
    --network-interfaces "[
      {
        \"DeviceIndex\":0,
        \"SubnetId\":\"$SUBNET_ID\",
        \"Groups\":[\"$SG_ID\"],
        \"AssociatePublicIpAddress\":true,
        \"DeleteOnTermination\":true
      }
    ]" \
    --block-device-mappings "[
      {
        \"DeviceName\":\"/dev/sda1\",
        \"Ebs\":{\"VolumeSize\":$ROOT_VOLUME_SIZE,\"VolumeType\":\"gp3\",\"Encrypted\":true,\"DeleteOnTermination\":true}
      }
    ]" \
    --metadata-options HttpTokens=required,HttpEndpoint=enabled \
    --tag-specifications "ResourceType=instance,Tags=[{Key=Name,Value=$INSTANCE_NAME},{Key=Project,Value=Umrah-App},{Key=Environment,Value=Production},{Key=ManagedBy,Value=CloudShell}]" \
    --query 'Instances[0].InstanceId' \
    --output text)"

  aws ec2 modify-instance-attribute \
    --instance-id "$INSTANCE_ID" \
    --disable-api-termination

  aws ec2 wait instance-running --instance-ids "$INSTANCE_ID"
  aws ec2 wait instance-status-ok --instance-ids "$INSTANCE_ID"
fi

PUBLIC_IP="$(aws ec2 describe-instances \
  --instance-ids "$INSTANCE_ID" \
  --query 'Reservations[0].Instances[0].PublicIpAddress' \
  --output text)"

if [[ "$ALLOCATE_EIP" == "yes" ]]; then
  ALLOCATION_ID="$(aws ec2 allocate-address \
    --domain vpc \
    --tag-specifications "ResourceType=elastic-ip,Tags=[{Key=Project,Value=Umrah-App},{Key=Environment,Value=Production}]" \
    --query 'AllocationId' \
    --output text)"
  aws ec2 associate-address --instance-id "$INSTANCE_ID" --allocation-id "$ALLOCATION_ID"
  PUBLIC_IP="$(aws ec2 describe-addresses \
    --allocation-ids "$ALLOCATION_ID" \
    --query 'Addresses[0].PublicIp' \
    --output text)"
fi

if [[ -z "$PUBLIC_IP" || "$PUBLIC_IP" == "None" ]]; then
  echo "FAIL: Instance has no public IPv4 address."
  exit 1
fi

VPC_ID="$(aws ec2 describe-instances \
  --instance-ids "$INSTANCE_ID" \
  --query 'Reservations[0].Instances[0].VpcId' \
  --output text)"
SUBNET_ID="$(aws ec2 describe-instances \
  --instance-ids "$INSTANCE_ID" \
  --query 'Reservations[0].Instances[0].SubnetId' \
  --output text)"
SG_ID="$(aws ec2 describe-instances \
  --instance-ids "$INSTANCE_ID" \
  --query 'Reservations[0].Instances[0].SecurityGroups[0].GroupId' \
  --output text)"
EBS_ID="$(aws ec2 describe-instances \
  --instance-ids "$INSTANCE_ID" \
  --query 'Reservations[0].Instances[0].BlockDeviceMappings[0].Ebs.VolumeId' \
  --output text)"

echo "Waiting for SSH..."
SSH_OK=false
for attempt in $(seq 1 30); do
  if ssh -o StrictHostKeyChecking=accept-new \
         -o ConnectTimeout=10 \
         -i "$WORK_DIR/$KEY_NAME.pem" \
         "ubuntu@$PUBLIC_IP" "true" >/dev/null 2>&1; then
    SSH_OK=true
    break
  fi
  sleep 10
done
if [[ "$SSH_OK" != "true" ]]; then
  echo "FAIL: SSH is not reachable."
  exit 1
fi

echo "Configuring Ubuntu server..."
ssh -o StrictHostKeyChecking=accept-new \
  -i "$WORK_DIR/$KEY_NAME.pem" \
  "ubuntu@$PUBLIC_IP" \
  "DB_NAME='$DB_NAME' DB_USER='$DB_USER' bash -s" <<'REMOTE_SETUP'
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive

lsb_release -a
free -h
df -h

sudo apt update
sudo apt upgrade -y
sudo apt install -y \
  curl wget git unzip zip jq ca-certificates gnupg lsb-release \
  software-properties-common ufw fail2ban nginx mysql-server openssl

sudo add-apt-repository -y ppa:ondrej/php
sudo apt update
sudo apt install -y \
  php8.3 php8.3-cli php8.3-fpm php8.3-mysql php8.3-mbstring \
  php8.3-xml php8.3-curl php8.3-zip php8.3-bcmath php8.3-intl \
  php8.3-gd php8.3-opcache

cd /tmp
curl -fsSLo composer-setup.php https://getcomposer.org/installer
EXPECTED_SIGNATURE="$(curl -fsS https://composer.github.io/installer.sig)"
ACTUAL_SIGNATURE="$(php -r 'echo hash_file("sha384", "composer-setup.php");')"
if [[ "$EXPECTED_SIGNATURE" != "$ACTUAL_SIGNATURE" ]]; then
  rm -f composer-setup.php
  echo "FAIL: Composer installer signature mismatch."
  exit 1
fi
sudo php composer-setup.php --install-dir=/usr/local/bin --filename=composer
rm -f composer-setup.php

curl -fsSL https://deb.nodesource.com/setup_lts.x | sudo -E bash -
sudo apt install -y nodejs

sudo mkdir -p /var/www/umrah-app/{backend,frontend,backups,deployment}
sudo chown -R ubuntu:www-data /var/www/umrah-app
sudo find /var/www/umrah-app -type d -exec chmod 750 {} +
sudo find /var/www/umrah-app -type f -exec chmod 640 {} +

sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw --force enable

sudo systemctl enable nginx mysql php8.3-fpm fail2ban
sudo systemctl restart nginx mysql php8.3-fpm fail2ban

DB_PASSWORD="$(openssl rand -base64 24 | tr -d '\n')"
sudo mysql <<SQL
CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS '${DB_USER}'@'localhost' IDENTIFIED BY '${DB_PASSWORD}';
ALTER USER '${DB_USER}'@'localhost' IDENTIFIED BY '${DB_PASSWORD}';
GRANT ALL PRIVILEGES ON \`${DB_NAME}\`.* TO '${DB_USER}'@'localhost';
FLUSH PRIVILEGES;
SQL

sudo sh -c "umask 077; cat > /root/umrah-db.env <<EOF
DB_DATABASE=${DB_NAME}
DB_USERNAME=${DB_USER}
DB_PASSWORD=${DB_PASSWORD}
EOF"

php -v
php -m
composer --version
composer diagnose
node -v
npm -v
mysql --version
nginx -v
sudo nginx -t
sudo systemctl --failed
sudo ss -tulpn
REMOTE_SETUP

cat <<RESULT
PASS: EC2 instance and Ubuntu environment are ready.
Region: $AWS_REGION
Instance ID: $INSTANCE_ID
Instance Type: $INSTANCE_TYPE
AMI verified: official Ubuntu 24.04
Public IPv4: $PUBLIC_IP
VPC: $VPC_ID
Subnet: $SUBNET_ID
Security Group: $SG_ID
EBS Volume: $EBS_ID
Key Pair: $KEY_NAME

Database credentials were generated on the server and saved only at:
/root/umrah-db.env

SSH:
ssh -i $WORK_DIR/$KEY_NAME.pem ubuntu@$PUBLIC_IP

Remote project directories:
/var/www/umrah-app/backend
/var/www/umrah-app/frontend
/var/www/umrah-app/backups
/var/www/umrah-app/deployment
RESULT
