---
title: Member records
description: The Member records module of Tutti at a glance - card index, own data, honours, qualifications, fees and data protection.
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
- **Lists and association report:** addresses, phone numbers, birthdays and anniversaries as PDF or CSV, address labels
  and master sheets as PDF.
- **Leaving and data protection:** leaving the club ends functions, memberships and roles. The club sets the retention
  periods, and the information on everything stored about a person is available as PDF or JSON.

All functions are in the [Member records section of the features page](/en/features/#mitglieder).

## Who uses it

The membership secretary maintains the card index. They do not see fees and bank data, which need a permission of their
own. The committee reads the card index. A member sees only their own data and that of underage children they are guardian of. What a role may do
is described under [Roles and permissions](/en/docs/referenz/server/rollen-und-rechte/).

## First steps

1. For bank data, the operator sets `DATA_ENCRYPTION_KEY` first, see
   [Data protection for operators](/en/docs/referenz/server/datenschutz/). Everything else works without the key.
2. Switch on the module "Member records" for the group. It is off for new groups. Switching it on adds the existing
   members of the group to the card index.
3. In the administration under "Value lists", adjust statuses, areas and functions, and "Honours catalogue" and "Fee
   kinds" if you need them.
4. Under "Members", create the remaining people.
5. Whoever should use Tutti themselves gets a personal access link from their master sheet, see
   [Add members](/en/docs/verein/mitglieder-aufnehmen/#with-the-member-records).

While the module is on, members join the group only through the card index.

## Further reading

The page [Member records in detail](/en/docs/referenz/server/funktionen-mitglieder/) describes the functions of the
module.
