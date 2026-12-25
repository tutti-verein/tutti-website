---
title: Member records
description: The Member records module of Tutti at a glance - card index, own data, honours, qualifications, fee collection, import and data protection.
sidebar:
  order: 0
  label: Overview
---

The **Member records** module keeps the card index of the club, including members without a login such as supporters,
honorary members and children. The card index belongs to the club: all groups that have switched on the module work with
the same one.

## What the module does

- **Card index and master sheet:** status, areas, functions and instruments with their history, plus contacts, photo,
  custom fields, families and guardians. The member list can be evaluated for any date.
- **My data:** members maintain their address, contacts, photo and consents themselves. Under "Changed data" the
  membership secretary sees what has changed.
- **Groups and roles:** the area in the card index decides which group someone is a member of. A function can grant a
  role for as long as it runs.
- **Honours and qualifications:** honours due per year with an order list and notes for the laudatory speech, certificates
  with an expiry date.
- **Fees and bank data:** kinds of fees, fees per person and SEPA mandates. The IBAN is encrypted in the database, and
  Tutti logs who views or changes bank data.
- **Collecting fees:** work out the fees that are due and collect them by SEPA direct debit, see
  [Collect fees](#collect-fees).
- **Import:** take over members from CSV or Excel lists, see [Import members](#import-members).
- **Lists and association report:** addresses, phone numbers, birthdays and anniversaries as PDF or CSV, address labels
  and master sheets as PDF.
- **Leaving and data protection:** leaving the club ends functions, memberships and roles. The club sets the retention
  periods, and the information on everything stored about a person is available as PDF or JSON.

All functions are in the [Member records section of the features page](/en/features/#mitglieder).

## Who uses it

The membership secretary maintains the card index. They do not see fees and bank data, the treasurer takes care of
them. The committee reads the card index. A member sees only their own data and that of underage children they are guardian of. What a role may do
is described under [Roles and permissions](/en/docs/referenz/server/rollen-und-rechte/).

## First steps

1. For bank data, the operator sets `DATA_ENCRYPTION_KEY` first, see
   [Data protection for operators](/en/docs/referenz/server/datenschutz/). Everything else works without the key.
2. Switch on the module "Member records" for the group. It is off for new groups. Switching it on adds the existing
   members of the group to the card index.
3. In the administration under "Value lists", adjust statuses, areas and functions, and "Honours catalogue" and "Fee
   kinds" if you need them.
4. Under "Members", create the remaining people or [import](#import-members) them from a list.
5. Whoever should use Tutti themselves gets a personal access link from their master sheet, see
   [Add members](/en/docs/verein/mitglieder-aufnehmen/#with-the-member-records).

While the module is on, members join the group only through the card index.

## Import members

If the club already has its members in another program or in a spreadsheet, you take them over in the administration under
"Import". You need the permissions to edit members and to set up the module.

1. Upload up to 20 CSV or Excel lists at once. Tutti merges them into one person per member, by the member number or by
   name and date of birth.
2. Check the report: it shows what happens to each person. You assign columns and names that Tutti does not know. Tutti
   asks about similar names.
3. Take them over. People who are already in the card index only get what is missing, data are overwritten only on
   request.
4. If you want, add photos as a ZIP file, each picture named after the member number.

Tutti does not store the lists. The filter "Incomplete" of the member list then shows who still lacks contact data.
The import does not take over fees, bank data and mandates, the treasurer enters them on the member's record.

## Collect fees

Fees are collected by whoever has the permission for fees and bank data, from the start that is the treasurer. Tutti does
not debit anything itself: it creates a file that the club uploads and releases in its online banking.

1. The membership secretary or the board enters the creditor identifier and the IBAN of the club in the administration
   under "Fee kinds".
2. Under "Fee runs", create a run with due dates, fee kinds and the day of the collection.
3. Check the preview. It shows per payer what is collected and warns you, for example when an IBAN is missing or a mandate
   is missing or expired. Single payers can be left out.
4. Close the run and upload the file to the bank, one bank working day before the collection at the latest. After that the
   run cannot be changed any more.
5. Tell the members the amount and the day beforehand, 14 days before the collection unless agreed otherwise.
6. When a debit is returned, you enter the day, the reason and the charge of the bank. The fee of the member is then
   open again, and the next run can collect it once more.

"Charged fees" lists open, paid and waived fees. You enter transfers and cash payments there by hand. When the
[accounting](/en/docs/buchhaltung/) is on too, closing a run creates a suggestion for the booking.

## Further reading

The page [Member records in detail](/en/docs/referenz/server/funktionen-mitglieder/) describes the functions of the
module.
