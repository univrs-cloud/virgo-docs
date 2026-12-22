---
title: Dashboard
description: The node's status, its nodes, apps, shortcuts, folders and backup disks at a glance.
sidebar:
  order: 2
---

The **Dashboard** is the first page after signing in. It shows how the node is doing, and brings its apps, shortcuts, folders and backup disks together in one place. This page describes it as administrators see it.

![The Dashboard](../../../assets/management/dashboard.png)

## Stats

The top of the **Dashboard** shows the node's resources as they change, in one row of columns. Above them, **Uptime** shows how long the node has been running since it last started.

![The node's status](../../../assets/management/dashboard-status.png)

- **CPU:** how busy the processor is, with a chart over time. Under the chart: its temperature, and the fan speed when the node has a fan.
- **RAM:** how much memory is in use, with a chart where the cache is stacked on top. See [RAM](#ram) below.
- **Network:** the traffic on the node's network connection over time, with the connection's name and speed at the top. Under the chart: received (↓) and sent (↑).
- **VirgoOS:** how full the system drive is, with the space used under the bar.
- **Data:** how full the [storage pool](/management/system/storage/) is, with its health at the top and the space used under the bar. While a data integrity check runs, its progress shows above the bar.
- **UPS:** how charged the battery is, and whether the node runs on the grid or on battery. See [UPS](/management/ups/) for what happens during a power cut.

A percentage turns orange from 80% and red from 90%. The **Data** and **UPS** columns turn yellow, orange or red as a whole when something needs attention, such as a degraded pool or a node running on battery.

### Drives

Next to the pool's health, and next to **VirgoOS** for the system drive, a badge with a drive icon and a number appears when drives need attention. The number is how many. A drive counts when:

- it gets too warm, in yellow, or too hot, in red;
- its own health check (SMART) reports a warning, in orange, or an error, in red;
- the pool reports read, write or checksum errors on it, or no longer uses it, in red.

The badge takes the color of the worst one. Hover over it to see each drive and what it reports. Select it to open [Storage](/management/system/storage/).

![Two drives that need attention](../../../assets/management/dashboard-drives.png)

### RAM

The RAM chart splits the node's memory in two parts that add up:

- **In use:** memory that apps, system services and the node itself hold. The percentage at the top of the column counts only this part.
- **Cache:** recently used files and folders kept in memory, so opening them again does not need the drives. Its limit is the most memory it may use, which you set in [RAM cache](/management/node/settings/#ram-cache).

The cache is the ZFS ARC, the memory cache of the storage pool. It fills up as files are read and keeps the ones that are read again. It gives memory back when apps need it, so it is not counted as in use. A cache well below its limit is normal: it only grows as far as the files you use need.

At the top of the column, the cache hit rate is the share of reads served from memory instead of the drives, counted since the node last started. Higher is better: above 90% the cache is doing its job. A lower rate on a node that keeps reading the same files suggests a larger limit would help. Some work, such as copying or streaming large files once, keeps the rate low whatever the limit, because those files are not read again.

Hover over **In use** or **Cache** to see how much memory each part holds, and over the underlined text for a short reminder of each part.

### Looking back

The node records CPU, RAM and network every second and keeps the last hour, even while nobody has the page open. The bar above the columns picks which part of that hour the three charts show, and names that part next to it. It starts at the last 10 minutes and follows along as time passes.

- Drag the highlighted box back along the bar to see an earlier moment. The charts stay on that moment until you drag the box back to the right end, where they follow along again.
- Drag either end of the box to show more or less time, up to the whole hour.
- Select anywhere else on the bar to move the box there.
- Double-click the bar to go back to the last 10 minutes.

Hover over any of the charts to see the time and every reading at that moment, including the processor's temperature. A line marks the same moment on all three charts.

![Hovering over the CPU chart](../../../assets/management/dashboard-status-hover.png)

Each point on a chart is the average reading over a few seconds. Seconds the node did not record, such as while it restarted, show as 0.

## Security

Under the stats, the **Security** card shows how many IPs the node is blocking right now, and how many of them each service blocked: [Traefik](/management/resources/apps/traefik/), [MailServer](/management/resources/apps/mailserver/) when it is installed, and SSH. Select it to see them all in one list.

![The Security card](../../../assets/management/dashboard-security.png)

![The blocked IPs](../../../assets/management/dashboard-blocked.png)

Each IP is listed once, with every service that blocked it, why, when the block started and when it ends. When more than one service is blocking IPs, select a service at the top to see only the IPs it blocked. Select **Unblock** to lift every block on that IP right away. An IP blocked by Traefik also shows its [attack details](/management/resources/apps/traefik/#blocked-ips).

## Nodes

The top of the **Dashboard** lists this node, marked **this node**, together with the other nodes on your network. Each node shows its address, and the node holding the [virtual IP](/management/system/network/#interface) shows that address too, next to a ghost icon.

### Adopting a node

A node found on your network that is not part of the cluster has a dashed outline and an **Adopt** button.

![A node ready to be adopted](../../../assets/management/dashboard-adopt.png)

Adopting it joins it to this node's cluster, where it shares the virtual IP. Each node in the cluster is then reachable at its own name, for example `porrima.virgo.univrs.cloud`, through the same port forwarding. The cluster's own address, for example `virgo.univrs.cloud`, opens the node that holds the virtual IP.

Only the node holding the virtual IP can adopt another. When **Adopt** is unavailable, hover over it to see why.

### Adopted nodes

An adopted node has a green dot while it can be seen on your network, and a red one when it cannot. Hover over the dot to see which. Open its menu:

![An adopted node's menu](../../../assets/management/dashboard-nodes.png)

- **Hand over virtual IP:** when this node holds the virtual IP, move it to that node. See [Moving the virtual IP](#moving-the-virtual-ip).
- **Take over virtual IP:** when that node holds the virtual IP, or was the last to hold it, move it to this node.
- **Remove node:** take the node out of the cluster. The virtual IP stays where it is. While no node holds the virtual IP, nodes cannot be removed: take it over first.

### Moving the virtual IP

The apps, folders and backup disks of the cluster run on the node that holds the virtual IP, so they move together with it. Both **Hand over virtual IP** and **Take over virtual IP** say what is about to happen and ask you to confirm.

On the node that holds the virtual IP, **Hand over virtual IP** moves it to the other node:

![Confirming the handover to another node](../../../assets/management/dashboard-handover.png)

On another node, **Take over virtual IP** moves it to that node:

![Confirming the takeover from another node](../../../assets/management/dashboard-takeover.png)

While both nodes are running, the message lists the apps, folders and backup disks that are not [replicated](/management/resources/replication/) to the node taking over. Their latest data stays on the node that held the virtual IP, and they cannot be used until that node holds it again. To move them too, cancel, turn their replication on and wait until they are **In sync**.

The apps, folders and backup disks cannot be used while the virtual IP is moving, and a spinning gear takes the place of the menu on the adopted nodes. See [Taking over](/management/resources/replication/#taking-over) for what happens step by step, and for taking over from a node that stopped working.

### External backup nodes

A node at another location, reached through a VPN, can keep the backups of this node. It never joins the cluster and never takes over the virtual IP. Both nodes have to run the same version, and the VPN has to let each node reach the other: the other node takes the backups by connecting to this one. A node on the same network cannot be added this way: adopt it as a node instead.

On the node that holds the virtual IP, select **Adopt** on **External backup node** and enter the other node's IP address.

![Asking a node at another location to keep the backups](../../../assets/management/dashboard-external.png)

This node then waits for the other node to answer.

![Waiting for the other node to answer](../../../assets/management/dashboard-external-waiting.png)

On the other node, a message asks whether to keep this node's backups. Its administrator has 5 minutes to answer.

![The request on the other node](../../../assets/management/dashboard-external-request.png)

- **Accept:** the other node keeps this node's backups.
- **Deny:** turn the request down.
- **Block:** turn the request down and refuse every request from that address from now on. The address is listed under [Blocked addresses](/management/system/network/#blocked-addresses), where the block can be lifted.

When the request is accepted, both nodes confirm it. On the other node:

![The request accepted on the other node](../../../assets/management/dashboard-external-accepted.png)

On this node:

![The other node adopted as an external backup node](../../../assets/management/dashboard-external-adopted.png)

When the request is turned down, or cannot go through, this node shows why.

![The request declined by the other node](../../../assets/management/dashboard-external-declined.png)

When the other node blocks the request, it confirms the block there:

![The request blocked on the other node](../../../assets/management/dashboard-external-blocking.png)

And this node shows that it was blocked:

![This node blocked by the other node](../../../assets/management/dashboard-external-blocked.png)

Once accepted, each node lists the other with an **external** badge. Its menu only has **Remove node**, which stops the backups between the two nodes.

### Replication problems

When a [replication](/management/resources/replication/) to a node has failed or fallen behind, that node's card shows a warning badge with how many. It is red when at least one has failed, and orange when they are only behind. Select it to see the apps, folders and backup disks involved, each marked **Failed** or **Behind**, then select one to open its page.

![Replication problems on an adopted node](../../../assets/management/dashboard-replication-problems.png)

## Apps and shortcuts

Apps and [shortcuts](/management/resources/shortcuts/) are grouped by category. Select a card to open it.

Each app shows how many of its containers are running, for example **1 / 1**: green when all of them are, yellow when only some are, and red when none are. An app that is not running, or has no page of its own such as Gitea Runner, is greyed out and cannot be opened. A green download badge means an update is available for it.

### Opening in a window

On a computer screen, a card with a window icon can also open inside the node's interface, without leaving it for another browser tab. Select the icon to open it. An app with more than one address asks which one to open. Apps that cannot be shown this way, and shortcuts that are not [reached through the node](/management/resources/shortcuts/#reaching-a-device-through-the-node), have no icon.

The window fills the page and gets its own entry in the menu, under **Dashboard**, with the icon and name of what you opened. Several windows can be open at once. Select an entry to hide its window or bring it back. Selecting any other page in the menu hides it too.

With the [menu collapsed](/management/#the-menu), the entries show only their icons, like a dock.

![Three apps open in windows, with the menu collapsed](../../../assets/management/dashboard-window.png)

With the menu expanded, hover over an entry, or select it, to show its two icons. The cross closes the window. The icon next to it turns it into a floating window, which you can drag by its title bar, resize from its edges, and minimize, maximize or close with the buttons in its corner.

![A floating window](../../../assets/management/dashboard-window-floating.png)

:::tip
Drag a floating window by its title bar to an edge of the page to fit it to that half, or to a corner to fit it to that quarter. A blue outline shows where it will land. Drag it away again and it goes back to the size it had.
:::

:::tip
Double-click a floating window's title bar to maximize it.
:::

:::tip
Drag the entries in the menu to put the open windows in the order you want.
:::

Open windows are remembered in this browser, in their order. After you reload the page, their entries are back in the menu, and each window loads when you select its entry. Restarting, shutting down or updating the node closes every window.

### Rearranging cards

Select the lines next to a category's name to rearrange its cards. The category turns purple and the lines become a check mark.

![A category ready to be rearranged](../../../assets/management/dashboard-reorder.png)

Drag and drop the cards into the order you want.

![Dragging a card into place](../../../assets/management/dashboard-reorder-drag.png)

Select the check mark to save the order. It applies to everyone who opens the **Dashboard** on this node. Each node in a cluster keeps its own order.

## Folders and backup disks

The [folders](/management/resources/folders/) and [backup disks](/management/resources/time-capsule/) are listed with a bar showing how full each one is. One that is turned off is greyed out.

## Weather

When a [location](/management/node/settings/#location) is set, the **Weather** card shows the current weather there. Select it for the forecast.
