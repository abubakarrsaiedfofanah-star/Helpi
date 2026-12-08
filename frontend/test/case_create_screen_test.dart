import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:helpi/core/app_state.dart';
import 'package:helpi/screens/case_create_screen.dart';
import 'package:provider/provider.dart';

void main() {
  testWidgets(
      'request form captures amount and country without asking its purpose',
      (tester) async {
    tester.view.physicalSize = const Size(360, 800);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    final state = AppState()
      ..user = {'id': 'member-1', 'countryCode': 'KE', 'supportGroup': 'OTHER'};
    await tester.pumpWidget(
      ChangeNotifierProvider.value(
        value: state,
        child: const MaterialApp(home: CaseCreateScreen()),
      ),
    );
    await tester.pump(const Duration(milliseconds: 100));

    expect(find.text('Country for this request'), findsOneWidget);
    expect(find.text('Request currency: KES'), findsOneWidget);
    expect(find.text('Request title'), findsNothing);
    expect(find.text('Tell helpers more'), findsNothing);
    expect(find.text('Describe the need'), findsNothing);
    expect(tester.takeException(), isNull);
  });
}
