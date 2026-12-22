---
title: Add members
description: How new members get into a group.
sidebar:
  order: 1
---

In Tutti, nobody becomes a member just by signing in. The board explicitly adds each person. That way, nobody
sees sheet music or members of a group they do not belong to.

This page applies to groups without the module Member records. When it is on, members join the group through the card
index, see [With the member records](#with-the-member-records).

## Steps

1. **Access at the sign-in provider.** The operator sets the person up at the club's sign-in provider, for example
   in PocketID or Microsoft Entra ID.
2. **First sign-in.** The person signs in to Tutti. Tutti creates them, but they see nothing yet and get a note
   saying they are not in any group yet.
3. **Add.** The board opens *Administration → Members* in its group. The person is listed in the section "Signed
   in but not in the group". Choosing "Add" makes them a member.
4. **Roles.** Whoever may manage roles picks the roles right when adding. Otherwise the person becomes a "Member",
   and further roles are added later, see [Assign roles](/en/docs/verein/rollen-vergeben/).

## With the member records

When the module [Member records](/en/docs/mitglieder/) is on in the group, adding people by hand is locked:

1. The membership secretary creates the person in the card index and enters the area of the group.
2. On the master sheet they create a personal access link. It is valid for 14 days and works only once, and there is a
   sheet to print with a QR code.
3. The person opens the link, signs in and confirms who they are. That makes them a member of the group.

When the area ends in the card index, the membership ends too.

## Good to know

- The list only shows people who have already signed in and are not in any group yet, or members of other groups
  of the same club.
- If the club's account is read-only or the member limit has been reached, nobody can be added.
- Anyone who wants to leave leaves the group themselves. Anyone who is a member through the card index contacts the
  membership secretary.
