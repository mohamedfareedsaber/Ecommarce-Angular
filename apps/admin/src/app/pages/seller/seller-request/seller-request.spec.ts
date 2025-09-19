import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SellerRequest } from './seller-request';

describe('SellerRequest', () => {
  let component: SellerRequest;
  let fixture: ComponentFixture<SellerRequest>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SellerRequest]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SellerRequest);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
