# Frontend source

`main.tsx` mounts the application. `App.tsx` coordinates the active data source, map, selected
cell, targets and Analyst context. Subdirectories separate typed data access, map rendering,
views, search, interactions and styles. Colocated `*.test.ts` files verify those contracts.
All scientific values arrive through an adapter; view components must not recompute or
invent model outputs. See [the frontend guide](../README.md) for build and test commands.
