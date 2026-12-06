import { TestBed } from '@angular/core/testing';
import { PaginationState } from '../../models/ui-state.model';
import { PaginationComponent } from './pagination.component';

describe('PaginationComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [PaginationComponent] });
  });

  it('converts the next-page action to a one-based page number', () => {
    const fixture = TestBed.createComponent(PaginationComponent);
    const state: PaginationState = { currentPage: 1, pageSize: 12, totalItems: 25 };
    fixture.componentRef.setInput('pagination', state);
    fixture.detectChanges();

    let requestedPage: number | undefined;
    const subscription = fixture.componentInstance.pageChange.subscribe(
      (page) => (requestedPage = page),
    );
    const nextButton = fixture.nativeElement.querySelectorAll('button')[1] as HTMLButtonElement;
    nextButton.click();

    expect(requestedPage).toBe(2);
    expect(fixture.nativeElement.textContent).toContain('Page 1 sur 3');
    subscription.unsubscribe();
  });

  it('disables next on the last page', () => {
    const fixture = TestBed.createComponent(PaginationComponent);
    fixture.componentRef.setInput('pagination', {
      currentPage: 3,
      pageSize: 12,
      totalItems: 25,
    } satisfies PaginationState);
    fixture.detectChanges();

    const nextButton = fixture.nativeElement.querySelectorAll('button')[1] as HTMLButtonElement;
    expect(nextButton.disabled).toBe(true);
  });
});
