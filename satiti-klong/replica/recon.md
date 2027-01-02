# Recon: SPSS Statistics

ใช้เฉพาะแหล่งสาธารณะ ไม่ได้เปิดตัวโปรแกรมจริง จึงไม่มีภาพหน้าจอและยืนยันจำนวนคลิกของต้นฉบับไม่ได้

## Sources

| แหล่ง | ใช้ทำอะไร |
|---|---|
| https://www.ibm.com/docs/en/spss-statistics/31.0.0?topic=edition-core-features | รายการคำสั่ง |
| https://www.ibm.com/docs/en/spss-statistics/29.0.0?topic=editor-variable-view | คุณสมบัติของตัวแปร |
| https://www.ibm.com/docs/en/spss-statistics/30.0.0?topic=introduction-running-analysis | ขั้นตอนสั่งวิเคราะห์ |
| https://www.ibm.com/docs/en/spss-statistics/30.0.0?topic=output-viewer-classic | หน้าผลลัพธ์ |
| https://guides.library.illinois.edu/spss/components | หน้าต่างหลัก |
| https://www.ibm.com/products/spss-statistics/pricing | ราคา (อ่าน 2 ม.ค. 2027) |
| https://www.gnu.org/software/pspp/pspp-dev/html_node/System-File-Format.html | โครงสร้างไฟล์ .sav |
| https://www.tandfonline.com/doi/full/10.1080/26939169.2025.2497550 | งานวิจัยเทียบการใช้งาน jamovi กับ SPSS |

## Core loop

เปิดข้อมูล → กำหนดความหมายของตัวแปร → เลือกสถิติจากเมนู → ใส่ตัวแปรลงช่อง → อ่านตารางผล → นำไปใส่รายงาน

## Screens

| ID | หน้าจอ | ในแอปนี้ |
|---|---|---|
| S01 | Data View | แท็บข้อมูล |
| S02 | Variable View | แท็บตัวแปร |
| S03 | กล่องสั่งวิเคราะห์ | กล่องเดียว ตัวเลือกอยู่ในหน้าเดียวกัน |
| S04 | Output Viewer | แท็บผลลัพธ์ |
| S05 | Transform / Data dialogs | เมนูแปลงค่า และข้อมูล |
| S06 | Syntax Editor | ไม่ทำ |

## Flows

- F01 เปิดไฟล์แล้วได้ตารางผลแรก: S01 → S03 → S04
- F02 แบบสอบถามจาก Google Forms: เปิด CSV → แปลงข้อความเป็นรหัส → S03 → S04
- F03 รวมคะแนนรายด้านแล้วทดสอบสมมุติฐาน: S05 → S03 → S04
- F04 ส่งผลเข้าเล่มรายงาน: S04 → Word

## Inferred data model

Dataset (name, filter) · Variable (name, label, type, decimals, value labels, missing values, measure) · Row · Output (procedure, parameters, blocks)
หลักฐาน: เอกสาร Variable View และรูปแบบไฟล์ .sav ความมั่นใจ: สูง

## Out of scope

โค้ด ไอคอน ข้อความช่วยเหลือ ชื่อ และเครื่องหมายการค้าของ IBM, โมดูลเสริม, การเชื่อมฐานข้อมูล, ส่วนขยาย R/Python

## Size

L ส่วนยากคือความถูกต้องของสถิติ ไฟล์ .sav และตารางข้อมูลขนาดใหญ่
