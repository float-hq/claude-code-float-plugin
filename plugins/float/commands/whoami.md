---
name: whoami
description: Show who you are in Float and which organization the tools act in
---

# /whoami

Call `get_session_context` and `list_organizations`. Reply with the user's name and role, the organization the tools
act in, and the user's other organizations: to work in one of those, they select it in the Float web app. If a tool
reports that no organization is selected, say so and follow the `setup` skill.
