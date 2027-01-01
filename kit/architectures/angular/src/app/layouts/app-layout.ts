import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { lucideHouse, lucidePackage } from '@ng-icons/lucide';
import { AppShell } from '@/components/kit/app-shell';
import { UserMenu } from '@/modules/auth/user-menu';

@Component({
  selector: 'app-layout',
  imports: [RouterOutlet, AppShell, UserMenu],
  template: `
    <app-shell name="__NAME__" [items]="items">
      <app-user-menu user />
      <!-- Without a box of its own, which would leave a gap above every page. -->
      <router-outlet class="contents" />
    </app-shell>
  `,
})
export class AppLayout {
  protected readonly items = [
    { to: '/', label: 'Início', icon: lucideHouse },
    { to: '/products', label: 'Produtos', icon: lucidePackage },
  ];
}
