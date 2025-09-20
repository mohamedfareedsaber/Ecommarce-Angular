import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-loading-spinner',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './loading-spinner.html',
  styleUrls: ['./loading-spinner.css']
})
export class LoadingSpinnerComponent {
  @Input() size: 'small' | 'medium' | 'large' = 'medium';
  @Input() message: string = 'Loading...';
  @Input() type: 'spinner' | 'dots' | 'skeleton' = 'spinner';
  @Input() fullScreen: boolean = false;
  @Input() overlay: boolean = false;

  get spinnerClass(): string {
    return `spinner ${this.size} ${this.type}`;
  }

  get containerClass(): string {
    const classes = ['loading-container'];
    if (this.fullScreen) classes.push('full-screen');
    if (this.overlay) classes.push('overlay');
    return classes.join(' ');
  }
}