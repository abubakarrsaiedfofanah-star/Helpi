import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:helpi/core/app_state.dart';
import 'package:helpi/screens/messages_screen.dart';
import 'package:provider/provider.dart';

void main() {
  testWidgets('member can open a chat, send a message, and see media and call controls',
      (tester) async {
    tester.view.physicalSize = const Size(360, 800);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    final state = AppState()
      ..access = 'test-access'
      ..user = {'id': 'demo-user', 'name': 'Test Member'};

    await tester.pumpWidget(
      ChangeNotifierProvider.value(
        value: state,
        child: const MaterialApp(home: MessagesScreen()),
      ),
    );
    await tester.pump();

    expect(find.text('Sarah Johnson'), findsOneWidget);
    await tester.tap(find.text('Orphan support request').first);
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 100));

    expect(find.text('Hello, I would like to connect and offer support.'), findsOneWidget);
    expect(find.byTooltip('Voice call'), findsOneWidget);
    expect(find.byTooltip('Video call'), findsOneWidget);

    await tester.enterText(find.byType(TextField), 'Thank you for reaching out.');
    await tester.tap(find.byTooltip('Send message'));
    await tester.pump();
    expect(find.text('Thank you for reaching out.'), findsWidgets);
    expect(tester.takeException(), isNull);

    await tester.tap(find.byTooltip('Attach image or video'));
    await tester.pumpAndSettle();
    expect(find.text('Choose an image'), findsOneWidget);
    expect(find.text('Choose a video'), findsOneWidget);
    await tester.binding.handlePopRoute();
    await tester.pumpAndSettle();

    await tester.tap(find.byTooltip('Voice call'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 300));
    expect(find.text('Calls are available when connected to Helpi.'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}
