import {LoggingService} from '../../services/logging.service';
import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
    name: 'numberPipe',
    standalone: false
})
export class NumberPipePipe implements PipeTransform {
  // var regex = /^[+-]?\d{1,3}(,\d{3})*(\.\d+)?$/;
  // value = value.replace(/[^0-9+-,.]/g, "");
  // var isValid = regex.test(value);
  // if(!isValid) {
  //   // value = value.substr(0,value.length-1);
  // } else {
  //   value = value.substr(0,value.length-1);
  // }
  transform(val) {
    LoggingService.log(val);
    if(val){
    val = this.format_number(val, '');
    }
    return val;
  }

  format_number(number, prefix) {
    number = number.toString();
    let thousand_separator = ',',
      decimal_separator = '.',
      regex = new RegExp('[^' + decimal_separator + '\\d]', 'g'),
      number_string = number.replace(regex, '').toString(),
      split = number_string.split(decimal_separator),
      rest = split[0].length % 3,
      result = split[0].substr(0, rest),
      thousands = split[0].substr(rest).match(/\d{3}/g);

    if (thousands) {
      let separator = rest ? thousand_separator : '';
      result += separator + thousands.join(thousand_separator);
    }
    result = split[1] != undefined ? result + decimal_separator + split[1] : result;
    return prefix == undefined ? result : (result ? prefix + result : '');
  };

}
