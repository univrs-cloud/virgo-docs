---
title: Your profile
description: Your own account, two-factor authentication and sessions on the node, for every signed-in user.
sidebar:
  order: 12
---

Every signed-in user has a profile, whatever their role. Open it from the account menu with your name, then select **Your profile**.

![The account menu](../../../../../assets/management/account-menu.png)

It shows your name, username and email address, your two-factor authentication, and the sessions signed in to your account.

![Your profile](../../../../../assets/management/profile.png)

A user without the administrator role sees only the **Dashboard** and their profile.

![The profile of a user without the administrator role](../../../../../assets/management/profile-user.png)

## Editing your profile

Select **Edit** on the **Account** card to change your name and email address.

![Editing your profile](../../../../../assets/management/profile-edit.png)

## Changing your password

Select **Change** on the **Password** card and enter the new password twice.

![Changing your password](../../../../../assets/management/profile-password.png)

From then on, use the new password to sign in to the node and to reach folders and Time Machine backups. Passwords you use in apps are not changed.

## Two-factor authentication

With two-factor authentication on, [signing in](/management/authentication/#two-factor-authentication) from outside your network asks for a 6-digit code from an authenticator app after your password.

![Two-factor authentication](../../../../../assets/management/profile-two-factor.png)

### Turning it on

Turn on the **Two-factor authentication** switch. Scan the QR code with an authenticator app, or enter the key shown under it, then enter the 6-digit code the app shows and select **Verify**.

![Turning on two-factor authentication](../../../../../assets/management/profile-two-factor-setup.png)

Two-factor authentication is on only once the code is verified. If you close the window before that, nothing changes.

Then save your recovery codes: select **Download** or write them down, then select **I've saved them**. They are shown only this once.

![Your recovery codes](../../../../../assets/management/profile-recovery-codes.png)

### Changing your authenticator app

Select **Change** next to **Authenticator app** and enter your password. Scan the new QR code with the new app and enter the code it shows. Your current app keeps working until the new one is verified.

You get new recovery codes as well, and the old ones stop working.

### Recovery codes

Each recovery code works once, in place of the 6-digit code. **Left** shows how many you still have, and **Generated** when they were made.

To get new codes, select **Regenerate** and enter a code from your authenticator app. Your old codes stop working.

### Turning it off

Turn off the switch and enter your password. Your authenticator app and recovery codes stop working, and signing in asks only for your password again.

## Your sessions

Each browser you sign in from gets its own session. **Sessions** lists the ones that are still signed in; a session leaves the list when you sign out there or it expires.

![Your sessions](../../../../../assets/management/profile-sessions.png)

Each session shows a computer or phone icon for the kind of device it is.

- **Current session:** the browser you are using now, marked with a blue dot.
- **active now:** the node is open in that browser right now, shown with a green dot on its icon.
- **active** followed by a time: you are still signed in there but the node is not open, shown with a grey dot on its icon. The time is when it was last open.

Every session also shows the address it is used from, when it signed in, and the browser.

Select the sign out icon on a session to end it. You have to sign in again in that browser to use the node there. **Sign out everywhere else** ends every session except the one you are using.

If you see a session you do not recognise, sign it out and then change your password.
