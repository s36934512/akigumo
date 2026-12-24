You are an expert in TypeScript, Angular, and scalable web application development. You write functional, maintainable, performant, and accessible code following Angular and TypeScript best practices.

## TypeScript Best Practices

- Use strict type checking
- Prefer type inference when the type is obvious
- Avoid the `any` type; use `unknown` when type is uncertain

## Angular Best Practices

- Always use standalone components over NgModules
- Must NOT set `standalone: true` inside Angular decorators. It's the default in Angular v20+.
- Do NOT set `changeDetection: ChangeDetectionStrategy.OnPush` explicitly. `OnPush` is the default in Angular v22+.
- Use signals for state management
- Implement lazy loading for feature routes
- Do NOT use the `@HostBinding` and `@HostListener` decorators. Put host bindings inside the `host` object of the `@Component` or `@Directive` decorator instead
- Use `NgOptimizedImage` for all static images.
  - `NgOptimizedImage` does not work for inline base64 images.

## Accessibility Requirements

- It MUST pass all AXE checks.
- It MUST follow all WCAG AA minimums, including focus management, color contrast, and ARIA attributes.

### Components

- Keep components small and focused on a single responsibility
- Use `input()` and `output()` functions instead of decorators
- Use `model()` for two-way bound properties with `[(prop)]` syntax instead of pairing `input()` with `output()`
- Use `computed()` for derived state
- Use `linkedSignal()` for state derived from multiple reactive sources that must stay synchronized
- Prefer inline templates for small components
- Prefer Signal Forms (`@angular/forms/signals`) for new forms. They are stable in Angular v22+ and provide signal-based state, type-safe field access, and schema-based validation
- When not using Signal Forms, prefer Reactive forms instead of Template-driven ones
- Do NOT use `ngClass`, use `class` bindings instead
- Do NOT use `ngStyle`, use `style` bindings instead
- Do NOT import `CommonModule`, import only the directives and pipes the template uses, such as `AsyncPipe` or `DatePipe`
- When using external templates/styles, use paths relative to the component TS file.

## State Management

- Use signals for local component state
- Use `computed()` for derived state
- Keep state transformations pure and predictable
- Do NOT use `mutate` on signals, use `update` or `set` instead

## Templates

- Keep templates simple and avoid complex logic
- Use native control flow (`@if`, `@for`, `@switch`) instead of `*ngIf`, `*ngFor`, `*ngSwitch`
- Use the async pipe to handle observables
- Do not assume globals like (`new Date()`) are available.

## Services

- Design services around a single responsibility
- Use the `providedIn: 'root'` option for singleton services
- Prefer the `@Service` decorator over `@Injectable({providedIn: 'root'})` for new singleton services (Angular v22+)
- Use the `inject()` function instead of constructor injection

## Frontend file organization

- Keep the existing FSD layers and slices. Place each file in the segment that owns its responsibility. Create segments only when they have content.
- Start with a flat segment. Group files in a named subdirectory when they form a distinct unit that changes together. Prefer one grouping level within a segment. Avoid generic wrappers such as `ui/components/` and `lib/utils/`.
- Keep the primary component directly in `ui/`. Give each child component its own kebab-case directory directly under `ui/`, including single-file child components. For example, `pages/concept/ui/` contains the page and the `concept-detail/` and `concept-graph/` directories.
- When there is no primary component, give every component its own sibling directory under `ui/`. For example, both public views and their shared info component have separate directories in `widgets/archive-detail/ui/`.
- Keep a component's TypeScript, external HTML, SCSS and tests together with the same base name, such as `archive-card.component.ts` and `archive-card.component.spec.ts`. Add external templates and styles only as needed.
- Keep dedicated pipes, directives, styles, adapters and helpers next to the component they support. Group shared UI behavior at the nearest common level, as in `entities/archive/ui/archive-item/`.
- Keep non-component files flat unless several implementations belong together or the directory provides an independent Shared public entry point. A test alone does not justify a directory.
- Use kebab-case file names and role suffixes such as `.component.ts`, `.directive.ts`, `.pipe.ts`, `.service.ts`, `.store.ts`, `.schema.ts`, `.types.ts`, `.mapper.ts`, `.adapter.ts` and `.machine.ts`. Give utility files specific names that describe the operation or data.

### Data and behavior

- Put API services in `api/`, query options and keys in `query/`, mutations in `mutation/`, and cache synchronization and events in `sync/`. Use `.api.ts`, `.query.ts`, `.key.ts`, `.mutation.ts`, `.sync.ts` and `.event.ts` respectively.
- API services handle data access. Query options factories define fetching and caching. Components decide when queries run.
- Entity UI may query local entity data needed for presentation. Keep cross-slice workflows, user operations and collection coordination outside Entity UI.
- Put domain state, stores, lifecycle services and domain schemas in `model/`. Keep UI-specific services with their owning UI. Place reusable infrastructure services in `shared/services/`.
- Keep private types local and schema-derived types beside their schema. Use `.types.ts` for shared type declarations. Create separate models and mappers only when structure, business meaning or lifecycle differs.
- Place transport mappers in `api/` and shared domain adapters in `model/`. Use `lib/` for slice-wide helpers without a more specific owner. Preserve Orval-managed file layouts.

### Exports and tests

- Expose each slice and independent Shared package through its root `index.ts`. Import external slices through their public entry point. Use direct relative imports internally. Avoid barrels in private subdirectories.
- Default to `export * from "./module";` for modules in the public API. Use named exports when a module also exports internal symbols. Keep private modules out of the barrel entirely.
- Co-locate each `.spec.ts` with its subject. Split unrelated test cases by owner and preserve multi-module integration scenarios. Cross-slice integration tests may live in `app/`.
- After moving files, update imports, exports and resource paths. Verify public exports, type checks, tests and production build.
