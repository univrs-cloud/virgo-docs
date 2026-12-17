---
title: Terminal
description: A command line on the node, opened over any page with a keyboard shortcut.
sidebar:
  order: 3.5
---

The terminal gives you a command line on the node, in a drawer that slides up over the page you are on.

## Who can open it

On the node itself, the terminal is there for administrators whose account has shell access. A user's details on [Users](/management/system/users/#managing-users) show whether they have it.

[Through your fleet](/management/authentication/#through-your-fleet), every node you can open has the terminal, and it signs in as the node's owner.

## Opening and hiding it

Press **Ctrl+`** to open the terminal. It opens from any page once you are signed in, except while the node is updating. Press it again to hide it, and once more to bring it back. This works on Mac too, with **Ctrl**, not **⌘**.

![The terminal over the Dashboard](../../../assets/management/terminal.png)

The drawer takes the bottom third of the page. The buttons at its top right:

- **Hide:** slides the drawer away. Whatever runs in the terminal keeps running, and is still there when you open it again.
- **Maximize:** lets the terminal fill the page. **Restore size** brings it back to a third. The size you choose is remembered in this browser.
- **Close:** ends the session. The next time you open the terminal, it starts a new one.

![The terminal filling the page](../../../assets/management/terminal-maximized.png)

**Esc** goes to the program running in the terminal, so it does not close the drawer.

## When the session ends

Typing `exit`, or losing the connection to the node, ends the session. The terminal says so, and pressing **Enter** starts a new one.
