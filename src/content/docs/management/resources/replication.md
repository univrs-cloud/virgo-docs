---
title: Replication
description: Keep the data of apps, folders and backup disks on other nodes, ready to take over or to restore from.
sidebar:
  order: 8
---

Replication sends the snapshots of an app, a folder or a backup disk to other nodes, so its data lives there too. A node in the cluster that holds the replicated data can take over if this node stops working. An [external backup node](/management/dashboard/#external-backup-nodes) keeps it so you can restore from it.

Nothing is replicated until you turn it on, for each app, folder or backup disk on its own. Replication sends snapshots, so their snapshots have to be on.

## Turning replication on

On the node that holds the virtual IP, open the details of an app, a folder or a backup disk and select **Protection**. **Replicate to** lists the adopted nodes and the external backup nodes, each with a switch. Turn a node's switch on to replicate there.

![Nextcloud replicated to an adopted node and an external backup node](../../../../assets/management/replication-protection.png)

The dot on a node is green while it can be seen on your network and red when it cannot. Hover over the info icon to see what the node is for: an adopted node can take over, an external one, marked **external**, keeps data you can restore from.

From then on, each new snapshot is sent to the node soon after it is taken. Only what changed since the last one is sent.

Turn the switch off to stop replicating to that node. The data already replicated stays there.

Apps that belong to the node itself, such as Traefik and Authelia, are never replicated, and **Replicate to** says so. A folder that shares a Nextcloud user's files follows Nextcloud's replication.

## Statuses

Under each node, a badge says how its replication is going:

- **Waiting:** the first replication starts with the next snapshot.
- **Replicating:** a replication is running. The bar and the percentage show how far it got; hover over the percentage to see how much has been sent.
- **In sync:** the latest snapshot has reached the node.
- **Behind:** snapshots are being taken, but none has reached the node in over a day.
- **Interrupted:** the connection dropped. The replication carries on a few minutes later, from where it stopped.
- **Failed:** the replication did not finish. The line next to the badge says why and when it is tried again.
- **Paused:** the snapshots are paused or off. Replication carries on when they are back on.
- **Stopped:** replication to that node is turned off.

Under the badge, **Last replicated** says when the latest replication finished and **Oldest snapshot** how far back the node's restore points go.

## In the lists

In the lists of apps, folders and backup disks, an icon next to the snapshots says how replication is going, taking the worst status among the nodes it goes to:

- **Green:** **In sync** on every node.
- **Gray:** **Waiting** or **Queued**.
- **Orange:** **Behind**, **Interrupted** or **Paused** on at least one node.
- **Red:** **Failed** on at least one node.
- **Crossed out:** not replicated to any node.

Hover over the icon to see each node with its status.

While a replication is running, a bar takes the place of the snapshots, with how far it got across all the nodes it goes to. Hover over the percentage to see the nodes and how much has been sent.

![Replication in the list of apps](../../../../assets/management/replication-apps.png)

Replications that are **Failed** or **Behind** also show on the [Dashboard](/management/dashboard/#replication-problems), on the card of the node they go to.

## On the other nodes

The other nodes in the cluster show what is replicated to them. On their **Apps**, **Folders** and **Time capsule** pages, a replicated app, folder or backup disk has the replicated icon in the **State** column. Those that exist on the node holding the virtual IP but are not replicated to this node have a crossed out icon and cannot be opened.

![Replicated apps on a node that does not hold the virtual IP](../../../../assets/management/replication-replica-apps.png)

Select a replicated one to open its details. They have only **Recovery**, with the restore points this node holds, and next to it:

- **State:** **Replicated**.
- **Replication:** the same status as on the node it comes from. **Disconnected** means that node has not been heard from in 15 minutes, for example because it is off or cannot be reached. Hover over the badge for more.
- **Last replicated** and **Oldest snapshot**, as above.
- **Source:** the node the data comes from.

![A replicated app's details](../../../../assets/management/replication-replica-details.png)

Users are replicated as well, and are marked with the same icon. They can sign in to this node only once it takes over the virtual IP.

External backup nodes keep the replicated data but do not list it on their pages.

## Taking over

When a node in the cluster takes over the virtual IP, the apps, folders and backup disks replicated to it become its own, with their restore points.

To move everything to another node on purpose, use **Hand over virtual IP** on the [Dashboard](/management/dashboard/#adopted-nodes). Every running app and every folder that is on has to be replicated to that node first. The node then stops its apps and file sharing, takes a last snapshot, replicates it, and hands over the virtual IP. The other node starts the apps that were running.
