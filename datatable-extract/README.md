# Data table extract

Copy this folder into a React and TypeScript app. The three table files, all copied `ui` components, and their local helpers use relative imports, so no source-app alias is needed.

`DataTableRowActions` passes `row.original` to its typed `onEdit` and `onDelete` callbacks. The original file parsed a crop-specific schema. Validate rows in the receiving app if that behavior is needed.

## Packages

Install the packages used by the copied files in the receiving app:

```sh
npm install @radix-ui/react-accordion@1.2.1 @radix-ui/react-alert-dialog@^1.1.15 @radix-ui/react-aspect-ratio@1.1.0 @radix-ui/react-avatar@^1.1.10 \
  @radix-ui/react-checkbox@^1.3.3 @radix-ui/react-collapsible@^1.1.12 @radix-ui/react-context-menu@2.2.2 @radix-ui/react-dialog@^1.1.15 \
  @radix-ui/react-dropdown-menu@^2.1.16 @radix-ui/react-hover-card@1.1.2 @radix-ui/react-icons@^1.3.2 @radix-ui/react-label@^2.1.7 \
  @radix-ui/react-menubar@1.1.2 @radix-ui/react-navigation-menu@1.2.1 @radix-ui/react-popover@^1.1.15 @radix-ui/react-progress@^1.1.7 \
  @radix-ui/react-radio-group@^1.3.8 @radix-ui/react-scroll-area@1.2.0 @radix-ui/react-select@^2.2.6 @radix-ui/react-separator@^1.1.7 \
  @radix-ui/react-slider@^1.3.6 @radix-ui/react-slot@^1.2.3 @radix-ui/react-switch@^1.2.6 @radix-ui/react-tabs@^1.1.13 \
  @radix-ui/react-toast@^1.2.15 @radix-ui/react-toggle@1.1.0 @radix-ui/react-toggle-group@1.1.0 @radix-ui/react-tooltip@^1.2.8 \
  @tanstack/react-table@^8.21.3 class-variance-authority@^0.7.1 clsx@^2.1.1 cmdk@^0.2.1 \
  date-fns@^4.1.0 embla-carousel-react@8.3.0 input-otp@^1.4.2 lucide-react@^0.505.0 \
  next-themes@0.3.0 react@18.0.0 react-day-picker@^8.10.1 react-dom@18.0.0 \
  react-hook-form@^7.62.0 react-resizable-panels@2.1.5 recharts@^2.15.4 sonner@1.5.0 \
  tailwind-merge@^2.6.0 tailwindcss@^3.4.17 tailwindcss-animate@^1.0.7 vaul@0.9.9
```

These versions come from this app's manifest or lockfile. Adapt them if the receiving app uses a different React version. `ui/sonner.tsx` expects a `next-themes` provider when rendered.

## Styling

These components use Tailwind CSS 3 classes and semantic color variables. Add the copied folder's `**/*.{ts,tsx}` files to the receiving app's Tailwind `content` paths. Add `require("./path/to/datatable-extract/tailwind.preset.cjs")` to its `presets` array, and import `theme.css` once after Tailwind's base styles. The consuming app must load Tailwind's base, components, and utilities.

## Example

```tsx
import { DataTable } from "./datatable-extract/data-table"
import { DataTableColumnHeader } from "./datatable-extract/data-table-column-header"
import { DataTableRowActions } from "./datatable-extract/data-table-row-actions"
```
