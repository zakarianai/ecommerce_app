import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { DemoToolbarComponent } from './shared/components/demo-toolbar/demo-toolbar.component';

@Component({
  imports: [DemoToolbarComponent, RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {}
