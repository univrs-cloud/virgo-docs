---
title: Traefik
description: The certificates Traefik holds, and seeing and unblocking the addresses it blocks.
sidebar:
  order: 6
---

Open Traefik's details to see its certificates and the addresses it blocks.

## Certificates

**Certificates** lists the certificates Traefik holds for the node's web addresses. Each one shows the addresses it covers, when it was issued and when it expires, the time left, who issued it, how it was verified, and what uses it: this node, an app or a shortcut. The dot on its icon turns orange when less than 14 days are left, and red under 7.

![Traefik's certificates](../../../../../assets/management/app-traefik-certificates.png)

An address still waiting for its certificate is marked **Waiting**, with the reason when Let's Encrypt could not issue it.

A certificate nothing uses any more is marked **Unused**. Select **Remove unused certificates** to delete them all. Traefik restarts afterwards, so every app and this page are unreachable for a few seconds.

## Blocked IPs

Traefik blocks addresses that attack the node's web addresses, such as by scanning for private files or trying known security holes. **Blocked IPs** lists them, with why each one was blocked, since when, and until when. Select **Unblock** to let an address back in.

Where they are known, each address also shows its attack details: the country and network it comes from, how many requests it made, their methods and the responses they got, what it targeted, the scenarios that caught it, the paths it asked for, the security holes (CVEs) it tried, and the user agents it sent.

![Traefik's blocked IPs](../../../../../assets/management/app-traefik-blocked.png)
