/// ISO 4217 minor unit precision for currencies used by the country registry.
int currencyMinorDigits(String currency) {
  const zero = {'BIF','CLP','DJF','GNF','ISK','JPY','KMF','KRW','PYG','RWF','UGX','VND','VUV','XAF','XOF','XPF'};
  const three = {'BHD','IQD','JOD','KWD','LYD','OMR','TND'};
  final code=currency.toUpperCase();
  if(zero.contains(code)) return 0;
  if(three.contains(code)) return 3;
  return 2;
}

int toMinorUnits(num amount,String currency) => (amount * _scale(currency)).round();
double fromMinorUnits(num amount,String currency) => amount / _scale(currency);
double _scale(String currency) => switch(currencyMinorDigits(currency)){0=>1,3=>1000,_=>100};
