---
title: Assign roles
description: Default roles and custom roles in a group.
sidebar:
  order: 2
---

Roles bundle permissions. Each member can have several roles, and the permissions add up.

## Default roles

Every group has these roles from the start:

- **Member** sees sheet music, setlists, and their own folder. In the group that leads the accounting, they also hand in
  their own expenses.
- **Board** manages the group and may do everything in every module.
- **Music librarian** maintains sheet music, imports, loans, and setlists.
- **Inventory manager** maintains the inventory.
- **Membership secretary** maintains the card index of the members, without fees and bank data.
- **Treasurer** keeps the accounting, plus fees, bank data and direct debits in the member records.
- **Auditor** views and audits the accounting without booking anything.
- **Committee** may do almost everything in the modules. They only read the card index, only hand in their own expenses in
  the accounting, and do not manage the group.

The exact permissions are described under [Roles and permissions](/en/docs/referenz/server/rollen-und-rechte/).

## Custom roles

Under *Administration → Roles*, you put together custom roles from individual permissions, for example a role that
may only lend out sheet music. Every change to roles is recorded in a history.

## Owners

Whoever may manage roles is an owner of the group. Every group keeps at least one owner, and Tutti prevents the
last one from losing their permissions.
