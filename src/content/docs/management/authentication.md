---
title: Authentication
description: Signing in to the node, the two-factor code, what is gated by an account, and signing out.
sidebar:
  order: 1
---

## Signing in

Open the node at its name, for example `https://spica.virgo.univrs.cloud`, and sign in with your username and password.

![Signing in](../../../assets/management/login.png)

Signing in only works through the node's name, not through its IP address.

Select **Remember me** to stay signed in on this browser for 7 days.

## Two-factor authentication

When you have [two-factor authentication](/management/system/users/profile/#two-factor-authentication) on, signing in from outside your network asks for a 6-digit code after your password. Open your authenticator app and enter the code it shows.

![Entering the 6-digit code](../../../assets/management/login-code.png)

If you do not have your authenticator app, select **Use a recovery code** and enter one of your recovery codes. Each recovery code works once.

Select **Sign out** to stop here and go back to signing in.

On your local network and over the VPN, the code is not asked for.

## On your local network and over the VPN

On your local network (addresses starting with `192.168`) and when connected through the node's VPN, nothing is gated by a node account.

The **Dashboard** opens without signing in, so anyone there can quickly find the shortcuts to the apps they want to open. To change anything on the node, select **Sign in**.

![The Dashboard without signing in](../../../assets/management/local.png)

Apps open without the node's sign-in too, but each app still asks you to sign in with its own account.

## Apps and the node's sign-in

From outside your network, not all apps are gated. Some are gated by a node account: you sign in to the node first, then to the app itself. The others only ask for their own sign-in.

## Failed attempts

After 3 failed sign-in attempts within 10 minutes, signing in from that address is blocked for 12 hours. A wrong 6-digit code counts as a failed attempt too.

## Signing out

Open the account menu with your name, then select **Sign out**.

![The account menu](../../../assets/management/account-menu.png)

That signs you out in the browser you are using. To sign out somewhere else, use the sessions in your [profile](/management/system/users/profile/).

## Through your fleet

When the node is registered with a fleet, you can also manage it from [fleet.univrs.cloud](https://fleet.univrs.cloud). There you sign in with your fleet account, not with a user of the node.
