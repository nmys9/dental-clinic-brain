import { Controller, Get } from '@nestjs/common';
import { type CountryOption, listCountries } from '../common/phone.js';

@Controller('countries')
export class CountriesController {
  @Get()
  list(): CountryOption[] {
    return listCountries();
  }
}
