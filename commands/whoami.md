---
name: whoami
description: Show who you are in Float and which organization the tools act in
---

# /whoami

Call `get_session_context` and `list_organizations`. Reply with the user's name and role, the organization this
session acts in, and the other organizations they can switch this session to with `/float-dev:switch <organization>`.
Switching in the Float web app does not move a terminal session. If a tool reports that no organization is selected,
say so and follow the `setup` skill.
