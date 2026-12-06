import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FooterComponent } from '../../../../shared/components/footer/footer.component';
import { HeaderComponent } from '../../../../shared/components/header/header.component';

@Component({
  imports: [FooterComponent, HeaderComponent, RouterLink],
  selector: 'app-forbidden-page',
  standalone: true,
  templateUrl: './forbidden-page.component.html',
})
export class ForbiddenPageComponent {}
