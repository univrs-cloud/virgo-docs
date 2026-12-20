---
title: Apps
description: Installing apps from the App center and managing them.
sidebar:
  label: Managing apps
  order: 4
---

**Apps** lists the apps installed on the node. The core apps installed during [setup](/setup/apps/) are always there; every other app is installed from the **App center**, or as a [custom app](/management/resources/apps/custom/).

![The Apps page](../../../../../assets/management/apps.png)

For each app, the list shows its name and addresses, how much CPU, RAM and network it uses, how much space its data and its snapshots take up, and its state: how many of its containers are running, green when all of them are, yellow when only some are, and red when none are. The icon next to the snapshots figure says whether the app's [snapshots](/management/resources/apps/snapshots/#snapshotting) are enabled, paused or disabled, and the one after it how its [replication](/management/resources/replication/#in-the-lists) is going. A key before an address means it has private access: only users signed in to the node can open it. Select an address to open the app. Sort the list by name or by any of the figures with the arrows in the column headers, and use **Search** to find an app by its name or address.

Narrow the list down with the filter button next to **Search**: **Status** for whether the app is running, partly running or stopped, **Updates** for whether an update is available, **Snapshots** for whether its snapshots are enabled, paused or disabled, **Replication** for whether it is [replicated](/management/resources/replication/), and **Category**. A choice in use turns blue and the button counts the filters in use. **Reset filters** removes them all.

![Filtering the apps by status](../../../../../assets/management/apps-filter.png)

## Installing an app

Select **App center**. **Explore** lists the apps you can install, and **Installed** the ones already on the node.

Some apps run on each node, the rest serve the whole cluster. In a cluster, apps are installed from the node that holds the virtual IP; on any other node the **App center** has no **Install** buttons.

![The App center](../../../../../assets/management/app-center.png)

Select **Install** on an app. The form describes the app, shows any note that comes with it, such as a port to forward on your router, and asks for the settings it needs. **Domain** is filled in with the node's domain, or with the node's full name for an app that runs on each node, and the app is reached at its own name under it, for example `nextcloud.virgo.univrs.cloud`.

![Installing Nextcloud](../../../../../assets/management/app-install.png)

With a domain of your own, you also choose the app's HTTPS certificate, starting from the one the node uses:

- **Let's Encrypt:** when the domain's DNS points to your network and port 80 is [forwarded](/setup/ports/) to the node. Browsers trust it everywhere.
- **Self-signed:** when port 80 is not forwarded, for example when the node is only used on your local network or is behind CGNAT. Browsers warn about it until you accept it.

![Installing Nextcloud with a domain of your own](../../../../../assets/management/app-install-custom.png)

While the app installs, its card shows **Installing...**. The node makes room for the app's data in the storage pool, downloads the app and starts it, and the app then appears in the list.

![Nextcloud installing](../../../../../assets/management/app-center-installing.png)

## Managing an app

Open an app's menu in the list, or use the buttons at the top of its details:

![An app's menu](../../../../../assets/management/apps-menu.png)

- **Update:** when an update is available, bring the app up to date. See [Updating an app](#updating-an-app).
- **Edit:** change the settings the app allows changing after it is installed. See [Editing an app](#editing-an-app).
- **Start**, **Restart** and **Stop:** start, restart or stop all of the app's containers.
- **Kill:** stop the app at once, without giving it time to shut down properly.
- **Recreate:** rebuild the app's containers from its template in the App center, keeping its settings and data.
- **Uninstall:** remove the app. Its data stays in the storage pool, and installing the app again picks it back up.

The core apps cannot be stopped, killed or uninstalled, because the node needs them.

An app can't be installed or started while another app uses a port it needs. Its **Install**, **Start**, **Restart** and **Recreate** are then disabled, and hovering them names the app to stop first.

:::tip
When an app misbehaves, **Recreate** it. Use **Kill** only when **Stop** does not work.
:::

While an action is running, a spinning gear takes the place of the menu.

### Updating an app

The node checks for app updates every day at midnight. When one is available, a green download badge appears next to the app's name. Select **Update** in its menu.

A notification follows the update while a spinning gear takes the place of the app's menu. The node fetches the app's latest template, downloads the new version of each of its containers, and restarts the app on it.

![Nextcloud updating](../../../../../assets/management/app-updating.png)

When the update finishes, the notification says so and the badge disappears. The app keeps its settings and data.

Before updating, the node takes a snapshot of the app. If the new version does not work out, [roll back](/management/resources/apps/snapshots/rollback/) to it.

![Nextcloud updated](../../../../../assets/management/app-updated.png)

### Editing an app

Some App center apps have settings that are safe to change after they are installed, such as their domain or their HTTPS certificate. Those apps have **Edit** in their menu, which opens a form with those settings. The other settings chosen at install are shown locked, so you can see how the app is set up; passwords that can't be changed are left out. Password fields start empty: leave them empty to keep the current password. Select **Update** to save the changes and restart the app.

![Editing Gitea](../../../../../assets/management/app-edit.png)

[Custom apps](/management/resources/apps/custom/#managing-a-custom-app) can be edited in full.

## An app's details

Select an app to open its details. **Services** shows the app's containers and **Recovery** its [restore points](/management/resources/apps/snapshots/#restore-points), each with how many there are. **Protection** says how its [snapshots](/management/resources/apps/snapshots/#snapshotting) are taken. [Traefik](/management/resources/apps/traefik/) also has **Certificates** and **Blocked IPs**, [Nextcloud](/management/resources/apps/nextcloud/) has **Apps** and **Accounts**, and [MailServer](/management/resources/apps/mailserver/) has **Domains**, **Accounts** and **Blocked IPs**. These extra tabs only appear while the app is running.

![Nextcloud's details](../../../../../assets/management/app-details.png)

Each container is listed with its image, the folders it mounts, its network addresses and ports, its web addresses with where each one forwards to inside the node, and how much CPU, RAM and network it uses. A key on a web address means it has private access. The dot on its icon is green while it runs, and its name shows how long it has been up since it last started. Hover over a badge for more, such as where each folder is mounted from. Each container can be started, restarted, stopped or killed on its own, with the buttons at the end of its row.

### Logs

Select **Logs** on a container to see its last 200 lines of output, followed by new lines as they come in. Its top bar counts and filters the lines the same way as a [service's log](/management/system/services/#logs).

![A container's logs](../../../../../assets/management/app-logs.png)

### Terminal

Select **Terminal** on a running container to open a command line inside it. Anything you change there outside the app's data is lost when the app is recreated or updated.

![A terminal in a container](../../../../../assets/management/app-terminal.png)

:::tip
Press **Ctrl+F**, or **⌘F** on a Mac, to find text in the terminal. **Enter** goes to the next match, **Shift+Enter** to the previous one, and **Esc** closes the search.
:::
