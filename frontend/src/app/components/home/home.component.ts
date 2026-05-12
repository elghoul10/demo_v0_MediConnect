import { Component, OnInit, AfterViewInit, ElementRef, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { CategoryService, Category } from '../../core/services/category.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css']
})
export class HomeComponent implements OnInit, AfterViewInit, OnDestroy {
  categories: Category[] = [];
  private observer: IntersectionObserver | null = null;

  constructor(
    private categoryService: CategoryService,
    private router: Router,
    private el: ElementRef
  ) { }

  ngOnInit(): void {
    this.categoryService.getCategories().subscribe(cats => {
      this.categories = cats;
    });
  }

  ngAfterViewInit(): void {
    this.initScrollAnimations();
  }

  ngOnDestroy(): void {
    if (this.observer) {
      this.observer.disconnect();
    }
  }

  private initScrollAnimations(): void {
    const options = {
      threshold: 0.1,
      rootMargin: '0px 0px -50px 0px'
    };

    this.observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('animated');

          // Animate counters if present
          const counters = entry.target.querySelectorAll('.stat-number');
          counters.forEach(counter => {
            this.animateCounter(counter as HTMLElement);
          });
        }
      });
    }, options);

    // Give a small delay to ensure all elements are rendered
    setTimeout(() => this.refreshObserver(), 500);
  }

  private refreshObserver(): void {
    const elements = this.el.nativeElement.querySelectorAll('.animate-on-scroll');
    elements.forEach((el: Element) => {
      this.observer?.observe(el);
    });
  }

  private animateCounter(element: HTMLElement): void {
    const targetStr = element.getAttribute('data-target');
    if (!targetStr) return;

    const target = parseInt(targetStr);
    const duration = 2000;
    const step = target / (duration / 16);
    let current = 0;

    const timer = setInterval(() => {
      current += step;
      if (current >= target) {
        element.textContent = target + (element.textContent?.includes('%') ? '%' : '+');
        clearInterval(timer);
      } else {
        element.textContent = Math.floor(current).toString();
      }
    }, 16);
  }

  getIconForCategory(name: string): string {
    const icons: any = {
      'Médecin': '👨‍⚕️',
      'Dentiste': '🦷',
      'Kiné': '🧘',
      'Pharmacie': '💊',
      'Clinique': '🏥',
      'Laboratoire': '🔬',
      'Vétérinaire': '🐾'
    };
    return icons[name] || '⚕️';
  }

  translateCategory(name: string): string {
    const ar: any = {
      'Médecin': 'طبيب',
      'Dentiste': 'طبيب أسنان',
      'Kiné': 'علاج طبيعي',
      'Pharmacie': 'صيدلية',
      'Clinique': 'عيادة',
      'Laboratoire': 'مختبر',
      'Vétérinaire': 'طبيب بيطري'
    };
    return ar[name] || 'طبي';
  }

  filterByCategory(categoryName: string): void {
    this.router.navigate(['/professionals'], { queryParams: { category: categoryName } });
  }
}
