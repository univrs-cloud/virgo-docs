---
title: Management
description: Managing a virgoOS node once setup is finished.
sidebar:
  label: Overview
  order: 0
---

Once setup is finished, you manage the node by signing in at the name you gave it during setup, for example `https://spica.virgo.univrs.cloud`.

## Who sees what

Users without the administrator role see only the **Dashboard** and their own [profile](/management/system/users/profile/). From the **Dashboard** they can open the apps that are gated by a node account, but each app still decides whether they get in.

Every other page in the menu is for [administrators](/management/system/users/#roles) only.

## In a cluster

What the whole cluster shares, such as its users, folders and the apps that serve the whole cluster, is managed on the node that holds the [virtual IP](/management/system/network/#interface). The other nodes show it, but adding, changing and restoring it is left to that node. Apps, folders and backup disks reach the other nodes through [replication](/management/resources/replication/), which you turn on for each of them. Your own account is the exception: you can edit it on any node. Shortcuts follow their address: see [Shortcuts in a cluster](/management/resources/shortcuts/#in-a-cluster).

## The menu

The menu on the left lists every page you can open. On a computer screen, select the button at its bottom, above your name, to collapse it and leave more room for the page.

![The button that collapses the menu](../../../assets/management/menu-toggle.png)

Collapsed, the menu shows only icons. Hover over one to see its name. Select the same button to expand the menu again.

![The collapsed menu](../../../assets/management/menu-collapsed.png)

The menu stays the way you left it in this browser. When it is longer than the screen, scroll it: a shadow at its top or bottom edge shows there is more in that direction.

## Searching and filtering

Lists have a **Search** field, and many have a filter button next to it. Its choices come in groups, and each choice shows how many items it matches. Select a choice to turn it on, and again to turn it off.

- In a group with only two choices, turning one on turns the other off. In a larger group, several can be on together.
- With choices on in more than one group, the list shows only the items that match all of those groups.
- **Any** clears its own group, and **Reset filters** clears them all.

The filter button counts the choices in use, and the number above the list says how many of the items are shown. The filters stay on in this browser until you clear them.

## Theme

Open the account menu with your name to choose how the interface looks:

- **Auto:** follows your device's light or dark setting, and changes along with it.
- **Light** or **Dark:** stays the same whatever your device uses.

![The account menu](../../../assets/management/account-menu.png)

The choice is remembered in this browser. A node opened [through your fleet](/management/authentication/#through-your-fleet) keeps its own choice, apart from the fleet's.

## Topics

- [Authentication](/management/authentication/): signing in and out, the two-factor code, and what is gated by an account.
- [Dashboard](/management/dashboard/): the node's status, its nodes, apps, shortcuts, folders and backup disks at a glance.
- [Terminal](/management/terminal/): a command line on the node, opened over any page with a keyboard shortcut.
- [UPS](/management/ups/): what the node does during a power cut, and when it shuts itself down.
- Resources
  - [Apps](/management/resources/apps/): installing apps from the App center and managing them.
    - [Nextcloud](/management/resources/apps/nextcloud/): updating the apps added inside Nextcloud and managing its accounts and groups.
    - [MailServer](/management/resources/apps/mailserver/): managing MailServer's domains, mail accounts, aliases and blocked IPs.
    - [Snapshots](/management/resources/apps/snapshots/): an app's restore points, and the ways to get files back from them.
      - [Browsing files](/management/resources/apps/snapshots/browse/): looking inside a restore point, seeing what changed since, and selecting what to get back.
      - [Searching files](/management/resources/apps/snapshots/search/): finding earlier and deleted files across every restore point.
      - [Restoring files](/management/resources/apps/snapshots/restore/): putting one file or a whole selection back into Nextcloud.
  - [Shortcuts](/management/resources/shortcuts/): links on the Dashboard to devices and websites, optionally reached through the node.
  - [Folders](/management/resources/folders/): shared folders for the computers on your local network.
  - [Time capsule](/management/resources/time-capsule/): backup disks for the Time Machine app on Macs.
  - [Snapshot rules](/management/resources/snapshot-rules/): how often apps and folders are snapshotted, how many snapshots are kept, and on which days and hours.
- System
  - [Storage](/management/system/storage/): the storage pool, its health, data integrity, usage and drives.
    - [Expanding the pool](/management/system/storage/expand/): growing the pool onto drives that are not part of it yet.
    - [Replacing a drive](/management/system/storage/drive-replace/): swapping a failed, failing or healthy drive for a new one.
  - [Users](/management/system/users/): the people who can sign in and their roles.
    - [Your profile](/management/system/users/profile/): your own name, email address, password, two-factor authentication and sessions.
  - [Services](/management/system/services/): the system services on the node, their logs, and starting or stopping them.
  - [Network](/management/system/network/): the node's name, its network interface, trusted proxies and firewall.
- Node
  - [Updates](/management/node/updates/): keeping virgoOS up to date.
  - [Settings](/management/node/settings/): fleet, notifications, location and the weather, RAM cache, and power.
  - [About](/management/node/about/): the versions of the software on the node and its hardware.
