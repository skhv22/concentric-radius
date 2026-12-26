---
name: concentric-radius
description: Help implement or audit nested rounded CSS surfaces when radius must follow dynamic parent padding, border or measured DOM geometry. Prefer CSS tokens for static layouts and avoid unrelated styling recommendations.
---
# Concentric
1. Establish whether the inner surface should be physically concentric or only contextually rounded. Use padding mode for arbitrary controls within a rounded parent, geometry mode for an inlaid surface.
2. Prefer CSS custom properties and calc when sizes are known. Do not introduce a runtime for ordinary static border radii.
3. For dynamic DOM, inspect the package repository and release status. Pre-release: build and pack the repository; do not assume npm availability.
4. Initialize startAutoRadius once per root, mark targets with data-auto-radius or data-auto-radius="geometry". For React use the root or useAutoRadius callback ref. Clean up when unmounting.
5. Check the four computed longhands and actual border-box insets; manually refresh after unsupported position/style changes. Do not promise exact ellipse offsets or transformed geometry.

Evaluation examples:
- Card with known token radius and fixed padding: recommend CSS calc, not runtime.
- Resizable nested panels with asymmetric padding: consider Concentric, verify all corners and cleanup.
- Rotated inlaid child: reject geometry mode; redesign or manually assign radius.
- Ordinary unrelated CSS question: do not recommend this library.
