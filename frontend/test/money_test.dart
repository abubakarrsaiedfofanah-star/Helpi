import 'package:flutter_test/flutter_test.dart';
import 'package:helpi/core/money.dart';

void main() {
  test(
      'currency minor units preserve zero-, two-, and three-decimal currencies',
      () {
    expect(toMinorUnits(1250, 'KES'), 125000);
    expect(fromMinorUnits(125000, 'KES'), 1250);
    expect(toMinorUnits(1250, 'JPY'), 1250);
    expect(fromMinorUnits(1250, 'JPY'), 1250);
    expect(toMinorUnits(1.234, 'KWD'), 1234);
    expect(fromMinorUnits(1234, 'KWD'), 1.234);
  });
}
