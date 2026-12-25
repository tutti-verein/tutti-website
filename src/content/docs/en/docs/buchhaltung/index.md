---
title: Accounting
description: The Accounting module of Tutti at a glance - bookings and receipts, bank reconciliation, expenses, donations, budget, reports and audit.
sidebar:
  order: 0
  label: Overview
---

The **Accounting** module keeps the income, expenses and receipts of the club, from the photo of a till receipt to the
audit report for the general assembly. The accounting belongs to the club and runs in exactly one group, the leading
group. The roles in this group decide who sees the bookings.

## What the module does

- **Bookings and receipts:** record income, expenses and transfers, split them over several accounts and book them with a
  receipt. Tutti creates recurring bookings such as the rent as drafts.
- **Bank reconciliation:** upload the bank statement, as a CAMT.053 file, CSV or the German activity report of PayPal. Tutti
  suggests bookings that fit, you confirm them.
- **Suggestions:** purchases and repairs from sheet music and inventory and the cash registers of events wait for the
  treasurer, with amount and receipt.
- **Expenses:** members hand in receipts, the treasurer approves them and creates a SEPA file for the transfers.
- **Donations:** gifts of money, gifts in kind and waived refunds, plus donation receipts as PDF. The receipts follow the
  templates of the German tax administration and are in German only.
- **Budget:** plan the year per cost center and compare plan and actual, also on the project.
- **Reports:** annual report for the general assembly, and income and expenses by the tax areas of a German club, as PDF,
  Excel and CSV.
- **Lock:** make finished periods final. After that, mistakes are only corrected with a reversal.
- **Audit:** the auditors check samples on their own device, ask questions and create the audit report.

All functions are in the [Accounting section of the features page](/en/features/#buchhaltung).

## Who uses it

- **The treasurer** books, reconciles the bank, decides on expenses and locks periods.
- **The auditors** see everything in the accounting and change nothing about it. Only people who do not book themselves can
  audit.
- **The board** has all permissions in the module.
- **The organizing team** of the leading group sees the budget totals per cost center, but no single booking.
- **Members** of the leading group hand in their own expenses and see only these. For everybody else, the treasurer enters
  the expense.

What a role may do exactly is described under [Roles and permissions](/en/docs/referenz/server/rollen-und-rechte/).

## First steps

1. For bank data, the operator sets `DATA_ENCRYPTION_KEY` first, see
   [Data protection for operators](/en/docs/referenz/server/datenschutz/).
2. Switch on the module "Accounting" in the group that should lead it. It is off for new groups, and the switch is locked
   in the other groups of the club afterwards.
3. Assign the roles "Treasurer" and "Auditor" in this group, see [Assign roles](/en/docs/verein/rollen-vergeben/).
4. The start page of the module shows under "First steps" what is still missing: fiscal year, VAT status, chart of
   accounts, money accounts and opening balances. For the chart of accounts there is an excerpt of the German SKR 42 for music clubs.
5. Create the first booking with "Add booking", or import a statement under "Bank reconciliation".

## Hand in an expense

1. Open the page "My expenses" under "For me" and choose "Hand in expense".
2. Take a photo of the receipt or upload it, enter amount, date and purpose.
3. Enter your IBAN, or do without the money and donate it.

The page shows how the expense stands. You can change or delete it until it is approved. If something is still missing, save
it as a draft that only you can see.

## What Tutti does not do

- **Book by itself:** suggestions, bank rules and recurring bookings only prepare things. Nothing is booked until
  somebody books the suggestion or draft.
- **Access the bank:** you upload bank statements, and you release transfers and direct debits in your online banking.
- **Give tax advice:** the club decides whether a donation is deductible or an account fits. Somebody who knows about taxes
  should look at the chart of accounts and the tax keys before the first closing.
- **Export to DATEV:** the reports are available as PDF, Excel and CSV.

## Further reading

The page [Accounting in detail](/en/docs/referenz/server/funktionen-buchhaltung/) describes the functions of the module.
