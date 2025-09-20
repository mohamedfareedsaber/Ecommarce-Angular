import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PrientProduct } from './prient-product';

describe('PrientProduct', () => {
  let component: PrientProduct;
  let fixture: ComponentFixture<PrientProduct>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PrientProduct]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PrientProduct);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
