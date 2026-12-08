import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../../core/app_state.dart';
import '../../core/case_categories.dart';
import '../../core/offline_manager.dart';
import '../../core/theme.dart';
import '../../core/money.dart';

class OfflineCaseCreateScreen extends StatefulWidget {
  const OfflineCaseCreateScreen({super.key});

  @override
  State<OfflineCaseCreateScreen> createState() =>
      _OfflineCaseCreateScreenState();
}

class _OfflineCaseCreateScreenState extends State<OfflineCaseCreateScreen> {
  final titleCtrl = TextEditingController();
  final descriptionCtrl = TextEditingController();
  final goalCtrl = TextEditingController();
  final cityCtrl = TextEditingController();
  String? category;
  String currency = 'KES';
  String country = 'KE';
  List<Map<String, dynamic>> countries = const [];
  bool busy = false;

  @override
  void initState() {
    super.initState();
    country = context
            .read<AppState>()
            .user?['countryCode']
            ?.toString()
            .toUpperCase() ??
        'KE';
    _loadCountries();
  }

  Future<void> _loadCountries() async {
    try {
      final data =
          jsonDecode(await rootBundle.loadString('lib/data/countries.json'))
              as List;
      final options = data
          .whereType<Map>()
          .map((item) => Map<String, dynamic>.from(item))
          .where((item) =>
              item['code'] is String &&
              item['name'] is String &&
              item['currency'] is String)
          .toList();
      final selected = options.cast<Map<String, dynamic>>().firstWhere(
            (item) => item['code'] == country,
            orElse: () => options.cast<Map<String, dynamic>>().firstWhere(
                  (item) => item['code'] == 'KE',
                  orElse: () => <String, dynamic>{},
                ),
          );
      if (mounted) {
        setState(() {
          countries = options;
          country = selected['code']?.toString() ?? country;
          currency = selected['currency']?.toString().toUpperCase() ?? currency;
        });
      }
    } catch (_) {}
  }

  @override
  void dispose() {
    titleCtrl.dispose();
    descriptionCtrl.dispose();
    goalCtrl.dispose();
    cityCtrl.dispose();
    super.dispose();
  }

  Future<void> saveDraftOffline() async {
    final goal = double.tryParse(goalCtrl.text.trim()) ?? 0.0;

    if (titleCtrl.text.trim().length < 5 ||
        descriptionCtrl.text.trim().length < 20 ||
        category == null ||
        goal <= 0) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text(
              'Enter a title, explain the need, choose a group, and add a valid amount.')));
      return;
    }

    HapticFeedback.mediumImpact();
    setState(() => busy = true);

    try {
      await OfflineManager.enqueueOfflineAction('/cases', 'POST', {
        'title': titleCtrl.text.trim(),
        'description': descriptionCtrl.text.trim(),
        'category': category!,
        'goalMinor': toMinorUnits(goal, currency),
        'currency': currency,
        'countryCode': country,
        if (cityCtrl.text.trim().isNotEmpty) 'city': cityCtrl.text.trim(),
      });

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
            content: Text(
                'Help request saved offline and queued for automatic sync!')));
        Navigator.pop(context);
      }
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Request Support (Offline)')),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
                color: navy, borderRadius: BorderRadius.circular(22)),
            child: const Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Icon(Icons.cloud_off, color: orange, size: 24),
                    SizedBox(width: 8),
                    Text('OFFLINE DRAFT MODE',
                        style: TextStyle(
                            color: orange,
                            fontSize: 12,
                            fontWeight: FontWeight.w800)),
                  ],
                ),
                SizedBox(height: 10),
                Text('Create requests without internet',
                    style: TextStyle(
                        color: Colors.white,
                        fontSize: 20,
                        fontWeight: FontWeight.w900)),
                SizedBox(height: 4),
                Text(
                    'Drafts are securely stored on your device and automatically synchronized when your connection is restored.',
                    style: TextStyle(color: Colors.white70, fontSize: 12)),
              ],
            ),
          ),
          const SizedBox(height: 24),
          TextField(
            controller: titleCtrl,
            maxLength: 100,
            textCapitalization: TextCapitalization.sentences,
            decoration: const InputDecoration(
                labelText: 'Request title',
                hintText: 'What support is needed?'),
          ),
          TextField(
            controller: descriptionCtrl,
            minLines: 3,
            maxLines: 5,
            maxLength: 2000,
            textCapitalization: TextCapitalization.sentences,
            decoration: const InputDecoration(
                labelText: 'Describe the need',
                helperText:
                    'Do not include passwords, account numbers, or exact addresses.'),
          ),
          const SizedBox(height: 12),
          DropdownButtonFormField<String>(
            initialValue: countries.any((item) => item['code'] == country)
                ? country
                : null,
            isExpanded: true,
            items: countries
                .map((item) => DropdownMenuItem<String>(
                      value: item['code'].toString(),
                      child: Text('${item['name']} · ${item['currency']}',
                          overflow: TextOverflow.ellipsis),
                    ))
                .toList(),
            onChanged: busy
                ? null
                : (value) {
                    if (value == null) return;
                    final selected = countries
                        .cast<Map<String, dynamic>>()
                        .firstWhere((item) => item['code'] == value);
                    setState(() {
                      country = value;
                      currency = selected['currency'].toString().toUpperCase();
                    });
                  },
            decoration:
                const InputDecoration(labelText: 'Country and local currency'),
          ),
          const SizedBox(height: 12),
          const Text('Your group',
              style: TextStyle(fontWeight: FontWeight.bold)),
          const SizedBox(height: 6),
          DropdownButtonFormField<String>(
            initialValue: category,
            decoration: InputDecoration(
                border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14))),
            items: caseCategoryLabels.entries
                .map((entry) => DropdownMenuItem(
                    value: entry.key, child: Text(entry.value)))
                .toList(),
            onChanged: (v) {
              setState(() => category = v);
            },
          ),
          const SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text('Amount you are seeking',
                        style: TextStyle(fontWeight: FontWeight.bold)),
                    const SizedBox(height: 6),
                    TextField(
                        controller: goalCtrl,
                        keyboardType: const TextInputType.numberWithOptions(
                            decimal: true),
                        decoration: const InputDecoration(hintText: '50000')),
                  ],
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text('Currency',
                        style: TextStyle(fontWeight: FontWeight.bold)),
                    const SizedBox(height: 6),
                    InputDecorator(
                      decoration: InputDecoration(
                          border: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(14))),
                      child: Text(currency),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          const Text('City / Location',
              style: TextStyle(fontWeight: FontWeight.bold)),
          const SizedBox(height: 6),
          TextField(
              controller: cityCtrl,
              decoration: const InputDecoration(hintText: 'e.g. Nairobi')),
          const SizedBox(height: 16),
          const SizedBox(height: 30),
          FilledButton.icon(
            style:
                FilledButton.styleFrom(minimumSize: const Size.fromHeight(52)),
            onPressed: busy ? null : saveDraftOffline,
            icon: const Icon(Icons.save_outlined),
            label: Text(busy ? 'Saving...' : 'Save Draft & Queue Offline',
                style: const TextStyle(fontWeight: FontWeight.bold)),
          ),
        ],
      ),
    );
  }
}
