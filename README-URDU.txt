
========================================
             SAIFNEX
        CREATE BEYOND LIMITS.
========================================

PROJECT INFORMATION
-------------------

Project Name: SAIFNEX
Website Type: Learning & Creative Platform
Frontend: HTML, CSS, JavaScript
Database: Supabase
Hosting: GitHub Pages


PROJECT STRUCTURE
-----------------

SAIFNEX/
|
|-- index.html
|-- styles.css
|-- script.js
|-- admin.html
|-- admin.css
|-- admin.js
|-- README-URDU.txt
|
|-- images/
    |
    |-- saifnex-logo.png


1. WEBSITE FILES
----------------

index.html:
ویب سائٹ کا بنیادی HTML اسٹرکچر۔

styles.css:
ویب سائٹ کا ڈیزائن، رنگ، لے آؤٹ اور Responsive Styling۔

script.js:
ویب سائٹ کے Frontend Functions، Learning Hub اور Contact Form۔

admin.html:
ایڈمن پینل کا HTML اسٹرکچر۔

admin.css:
ایڈمن پینل کی Styling۔

admin.js:
ایڈمن Login، Messages اور Learning Resources کا انتظام۔


2. SUPABASE CONFIGURATION
-------------------------

Supabase Dashboard کھولیں:

https://supabase.com/dashboard

اپنے پروجیکٹ میں جا کر Project URL اور Publishable Key حاصل کریں۔

script.js اور admin.js میں متعلقہ جگہ پر اپنی
Project URL اور Publishable Key درج کریں۔

IMPORTANT:
Frontend میں صرف Publishable Key استعمال کریں۔

Secret Key یا Service Role Key کبھی بھی
Frontend JavaScript میں شامل نہ کریں۔


3. REQUIRED DATABASE TABLES
---------------------------

Table 1: contacts

Required Columns:

id
created_at
full_name
email
subject
message
is_read


Table 2: learning_resources

Required Columns:

id
created_at
title
category
description
resource_url
resource_type


4. ADMIN PANEL
--------------

Admin Panel:

admin.html

Admin Login کے لیے Supabase Authentication
استعمال کیا جاتا ہے۔

Admin User کے app_metadata میں role = admin
موجود ہونا ضروری ہے۔

IMPORTANT:
Admin Access کو Supabase RLS Policies کے ذریعے
بھی محفوظ بنائیں۔

صرف Frontend JavaScript پر انحصار نہ کریں۔


5. GITHUB PAGES DEPLOYMENT
--------------------------

Step 1:
GitHub پر اپنا Repository کھولیں۔

Step 2:
تمام Project Files درست ناموں کے ساتھ Upload کریں۔

Step 3:
Repository Settings کھولیں۔

Step 4:
Pages میں جائیں۔

Step 5:
Deploy from a branch منتخب کریں۔

Step 6:
Branch میں main اور Folder میں / (root) منتخب کریں۔

Step 7:
Save کریں اور Deployment مکمل ہونے کا انتظار کریں۔


6. IMPORTANT CHECKS
-------------------

[ ] تمام فائلوں کے نام درست ہیں۔

[ ] Logo صحیح Folder میں موجود ہے۔

[ ] CSS Files HTML سے منسلک ہیں۔

[ ] JavaScript Files HTML سے منسلک ہیں۔

[ ] Supabase Configuration مکمل ہے۔

[ ] Database Tables موجود ہیں۔

[ ] RLS Policies محفوظ طریقے سے ترتیب دی گئی ہیں۔

[ ] Admin Authentication کام کر رہی ہے۔

[ ] Contact Form ٹیسٹ کیا گیا ہے۔

[ ] Learning Hub ٹیسٹ کیا گیا ہے۔

[ ] Mobile Responsive Design چیک کیا گیا ہے۔


7. TROUBLESHOOTING
------------------

اگر CSS کام نہ کرے:
styles.css کا نام اور Path چیک کریں۔

اگر JavaScript کام نہ کرے:
Browser Console میں Errors چیک کریں۔

اگر Login نہ ہو:
Supabase Authentication اور Admin Role چیک کریں۔

اگر Messages نظر نہ آئیں:
contacts Table اور RLS Policies چیک کریں۔

اگر Resources نظر نہ آئیں:
learning_resources Table اور RLS Policies چیک کریں۔

اگر Logo نظر نہ آئے:
images Folder اور Logo Filename چیک کریں۔


========================================
SAIFNEX
CREATE BEYOND LIMITS.
========================================
