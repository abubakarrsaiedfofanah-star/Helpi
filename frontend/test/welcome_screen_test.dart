import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:helpi/core/app_state.dart';
import 'package:helpi/screens/welcome_screen.dart';
import 'package:provider/provider.dart';

void main() {
  testWidgets('welcome screen fits a phone and continues into Helpi',
      (tester) async {
    tester.view.physicalSize = const Size(360, 800);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    final state = AppState()
      ..access = 'test-access'
      ..user = {'name': 'Amina'}
      ..welcomePending = true;

    await tester.pumpWidget(
      ChangeNotifierProvider.value(
        value: state,
        child: const MaterialApp(home: WelcomeScreen()),
      ),
    );
    await tester.pump(const Duration(milliseconds: 900));

    expect(find.text('Welcome to Helpi!'), findsOneWidget);
    expect(find.textContaining('Amina'), findsOneWidget);
    expect(find.text('Continue to Helpi'), findsOneWidget);
    expect(tester.takeException(), isNull);

    await tester.tap(find.text('Continue to Helpi'));
    await tester.pump();
    expect(state.welcomePending, isFalse);
  });
}
