import { Component, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DEMO_LOGIN_EMAIL, DEMO_LOGIN_PASSWORD } from '../../demo-data/mock-users';
import { DEMO_ROUTE_CATALOG } from '../../demo-data/demo-route-catalog';

@Component({
  imports: [RouterLink],
  selector: 'app-demo-home-page',
  standalone: true,
  templateUrl: './demo-home-page.component.html',
  styleUrl: './demo-home-page.component.css',
})
export class DemoHomePageComponent {
  protected readonly email = DEMO_LOGIN_EMAIL;
  protected readonly password = DEMO_LOGIN_PASSWORD;
  protected readonly groups = computed(() => {
    const modules = new Map<string, (typeof DEMO_ROUTE_CATALOG)[number][]>();
    for (const route of DEMO_ROUTE_CATALOG) {
      const entries = modules.get(route.module) ?? [];
      entries.push(route);
      modules.set(route.module, entries);
    }
    return [...modules.entries()].map(([name, routes]) => ({ name, routes }));
  });
}
