# AWS EC2 Setup — ملف Bash واحد

تم دمج AWS EC2 provisioning وإعداد Ubuntu في ملف واحد:

```text
aws/setup-umrah-ec2.sh
```

## التشغيل في AWS CloudShell

```bash
mkdir -p ~/umrah-infrastructure
cd ~/umrah-infrastructure
```

ارفع أو انسخ `setup-umrah-ec2.sh`، ثم نفّذ:

```bash
chmod 700 setup-umrah-ec2.sh
./setup-umrah-ec2.sh
```

## القيم الافتراضية

- Region: `eu-north-1`
- Instance: `t3.medium`
- Disk: `30 GB gp3`
- SSH CIDR: `156.214.204.166/32`
- Key Pair: `umrah-server-key`
- Instance Name: `umrah-production-server`
- Database: `umrah_app`
- Database User: `umrah_app`

لتغيير القيم:

```bash
export AWS_REGION="eu-north-1"
export SSH_CIDR="156.214.204.166/32"
export INSTANCE_TYPE="t3.medium"
export DB_NAME="umrah_app"
export DB_USER="umrah_app"
export ALLOCATE_EIP="no"
./setup-umrah-ec2.sh
```

لا تضع كلمة مرور قاعدة البيانات في الأمر أو الملف.

## ما ينفذه الملف

- فحص AWS identity وRegion.
- فحص Instance Type وVPC وSubnets.
- إنشاء أو إعادة استخدام Key Pair.
- إنشاء Security Group للسماح بـ22 من عنوان IP فقط و80 و443 للعامة.
- العثور على Ubuntu 24.04 الرسمي.
- إنشاء EC2، Root gp3 مشفر، وIMDSv2.
- تفعيل termination protection.
- انتظار running و2/2 status checks.
- الاتصال عبر SSH وتشغيل إعداد Ubuntu كامل.
- تثبيت PHP 8.3 وComposer وNode.js وMySQL وNginx وUFW وfail2ban.
- إنشاء قاعدة بيانات ومستخدمها بكلمة مرور مولدة تلقائياً.
- حفظ بيانات قاعدة البيانات فقط في `/root/umrah-db.env`.
- إنشاء مجلدات `/var/www/umrah-app/{backend,frontend,backups,deployment}`.

## الكلفة التقريبية

- EC2 `t3.medium`: مراجعة التكلفة الفعلية في AWS Pricing.
- gp3 30 GB: شريحة شهرية صغيرة.
- Elastic IP غير مفعل افتراضياً. فعّله فقط عند الحاجة بـ:

```bash
export ALLOCATE_EIP="yes"
```

لا ينفذ الملف نشر Laravel أو React؛ هو تجهيز البنية التحتية فقط.
