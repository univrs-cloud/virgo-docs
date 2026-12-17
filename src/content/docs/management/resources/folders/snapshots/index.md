---
title: Snapshots
description: A folder's snapshots, which folders have them, and getting files back from them.
sidebar:
  label: Restore points
  order: 5
---

A snapshot is a read-only copy of a folder's files as they were at one moment. The node takes them by itself and removes old ones, following the folder's [snapshot rule](/management/resources/snapshot-rules/). A snapshot only takes up space for what has changed since it was taken, so keeping many of them costs little.

In a folder's details, **Protection** says how its snapshots are taken and where they are [replicated](/management/resources/replication/), and **Recovery** holds its restore points.

## Snapshotting

**Protection** says whether the node takes snapshots of the folder, and how many of each kind it keeps. The dot on the **Protection** tab and the icon in the list show the same state: green for enabled, orange for paused and grey for disabled.

Where the snapshots come from depends on the folder.

### A new share

A folder added as a new share has snapshots of its own. The buttons next to the state change them:

- **Pause:** stop taking new snapshots. The ones already taken are kept.
- **Disable:** stop taking snapshots and delete the ones already taken, after you confirm.
- **Resume** or **Enable:** take snapshots again. When there is more than one [snapshot rule](/management/resources/snapshot-rules/), **Enable** first asks which one to follow.

![The Documents folder's snapshots](../../../../../../assets/management/folder-snapshots.png)

:::caution
Disabling snapshots permanently deletes every snapshot of the folder. Without them, files that are deleted, overwritten or encrypted by mistake cannot be recovered. To keep the existing snapshots, pause them instead.
:::

#### Rule

Under **Rule**, **Protection** shows the [snapshot rule](/management/resources/snapshot-rules/) the folder follows: when its snapshots are taken and how many of each kind are kept. Select the rule's name to choose another one, or **Manage rules** to open **Snapshot rules**. A folder without a rule of its own follows the default rule.

![Choosing the Documents folder's rule](../../../../../../assets/management/folder-snapshot-rule.png)

A paused folder keeps its rule, and follows it again when resumed. A disabled folder has no rule.

### A Nextcloud user's folder

A folder that shares a Nextcloud user's files has Nextcloud's snapshots. **Protection** shows Nextcloud's state, says it follows Nextcloud, and has no buttons: change it in [Nextcloud's snapshots](/management/resources/apps/snapshots/#snapshotting).

![The snapshots of Olivia's Nextcloud folder](../../../../../../assets/management/folder-share-snapshots.png)

A folder that shares a Nextcloud group folder shows Nextcloud's state too, but its files can only be searched, browsed and restored from [Nextcloud's snapshots](/management/resources/apps/snapshots/#getting-files-back).

### Downloads

A folder that shares Downloads has no snapshots.

## Restore points

**Recovery** lists the folder's restore points, on the same [timeline](/management/resources/apps/snapshots/#timeline) as an app's.

## Getting files back

The files in a folder's restore points can be searched, browsed and restored, and everything stays inside that folder. In a Nextcloud user's folder, the other users' files, the trash and the group folders do not show up.

| You know | Start here |
| --- | --- |
| Roughly when things were still right | [Browse files](/management/resources/folders/snapshots/browse/) of that restore point |
| The name of the file, but not when it went missing | [Search](/management/resources/folders/snapshots/search/) every restore point at once |
| Which version you want | [Restore](/management/resources/folders/snapshots/restore/) it, or download it to your computer |

The node catalogues the files in the folders' snapshots by itself, every hour at ten past. Searching, and what **Browse files** says about changes, both rely on that catalogue, so a new share shows them after its first run, and the newest changes show up after the next one.

To put a whole folder back as it was at a restore point, see [Rolling back](/management/resources/folders/snapshots/rollback/).
