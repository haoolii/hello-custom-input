import { ApplicationConfig, importProvidersFrom } from '@angular/core';
import { provideRouter } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideHttpClient } from '@angular/common/http';
import { registerLocaleData } from '@angular/common';
import en from '@angular/common/locales/en';
import { en_US, provideNzI18n } from 'ng-zorro-antd/i18n';
import { FormlyModule } from '@ngx-formly/core';
import { FormlyNgZorroAntdModule } from '@ngx-formly/ng-zorro-antd';
import { routes } from './app.routes';
import { FormlyTemplateInputComponent } from './components/formly-template-input/formly-template-input.component';
import { FormlyTemplateInputSimpleComponent } from './components/formly-template-input-simple/formly-template-input-simple.component';

registerLocaleData(en);

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    provideNzI18n(en_US),
    importProvidersFrom(
      ReactiveFormsModule,
      FormlyModule.forRoot({
        types: [
          { name: 'template-input', component: FormlyTemplateInputComponent },
          { name: 'template-input-simple', component: FormlyTemplateInputSimpleComponent },
        ],
      }),
      FormlyNgZorroAntdModule,
    ),
    provideAnimationsAsync(),
    provideHttpClient(),
  ],
};
