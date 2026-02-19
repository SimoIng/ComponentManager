import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Assemblaggio } from './assemblaggio';

describe('Assemblaggio', () => {
  let component: Assemblaggio;
  let fixture: ComponentFixture<Assemblaggio>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Assemblaggio]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Assemblaggio);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
