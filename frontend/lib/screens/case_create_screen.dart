import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';

import '../core/app_state.dart';
import '../core/case_categories.dart';
import '../core/localization.dart';
import '../core/money.dart';
import '../core/theme.dart';

class CaseCreateScreen extends StatefulWidget {
  const CaseCreateScreen({super.key, this.forSomeoneElse = false});

  final bool forSomeoneElse;

  @override
  State<CaseCreateScreen> createState() => _CaseCreateScreenState();
}

class _CaseCreateScreenState extends State<CaseCreateScreen> {
  final title = TextEditingController();
  final description = TextEditingController();
  final goal = TextEditingController();
  final alias = TextEditingController();
  final currencyInput = TextEditingController(text: 'KES');
  String? category;
  String country = 'KE';
  List<String> currencies = const [];
  List<Map<String, dynamic>> countryOptions = const [];
  bool countryEnabled = true;
  int _currencyRequestId = 0;
  bool busy = false;
  bool anonymous = false;
  late bool postingForSomeoneElse;

  @override
  void initState() {
    super.initState();
    final user = context.read<AppState>().user;
    postingForSomeoneElse = widget.forSomeoneElse;
    country = user?['countryCode']?.toString().toUpperCase() ?? 'KE';
    final savedGroup = user?['supportGroup']?.toString();
    category =
        !postingForSomeoneElse && caseCategoryLabels.containsKey(savedGroup)
            ? savedGroup
            : null;
    _loadCurrency();
    final identityMode = user?['publicIdentityMode']?.toString();
    anonymous = postingForSomeoneElse ||
        identityMode == 'ANONYMOUS' ||
        identityMode == 'ALIAS';
    alias.text =
        postingForSomeoneElse ? '' : user?['publicAlias']?.toString() ?? '';
  }

  Future<void> _loadCurrency() async {
    final requestId = ++_currencyRequestId;
    final selectedCountry = country;
    final api = context.read<AppState>().api;
    if (countryOptions.isEmpty) {
      try {
        final data = jsonDecode(
          await rootBundle.loadString('lib/data/countries.json'),
        ) as List<dynamic>;
        final options = data
            .whereType<Map>()
            .map((item) => Map<String, dynamic>.from(item))
            .where((item) => item['code'] is String && item['name'] is String)
            .toList();
        if (mounted) setState(() => countryOptions = options);
      } catch (_) {}
    }

    try {
      final config = await api.countryOperations(selectedCountry);
      final configured = config['currencies'];
      if (configured is List) {
        final choices = _validCurrencyCodes(configured);
        if (config['configured'] == true || choices.isNotEmpty) {
          if (mounted && requestId == _currencyRequestId) {
            setState(() {
              currencies = choices;
              countryEnabled = config['enabled'] != false;
              currencyInput.text = choices.isEmpty ? '' : choices.first;
            });
          }
          return;
        }
      }
    } catch (_) {}

    final entry = countryOptions.cast<Map<String, dynamic>>().firstWhere(
          (countryEntry) => countryEntry['code'] == selectedCountry,
          orElse: () => <String, dynamic>{},
        );
    final localCurrency = entry['currency']?.toString().toUpperCase();
    if (mounted && requestId == _currencyRequestId) {
      setState(() {
        countryEnabled = true;
        currencies = localCurrency != null &&
                RegExp(r'^[A-Z]{3}$').hasMatch(localCurrency)
            ? [localCurrency]
            : const [];
        currencyInput.text = currencies.isEmpty ? '' : currencies.first;
      });
    }
  }

  List<String> _validCurrencyCodes(Iterable<dynamic> values) => values
      .whereType<String>()
      .map((value) => value.toUpperCase())
      .where((value) => RegExp(r'^[A-Z]{3}$').hasMatch(value))
      .toSet()
      .toList();

  void _selectCountry(String? value) {
    if (value == null) return;
    setState(() {
      country = value;
      currencies = const [];
      currencyInput.clear();
      countryEnabled = true;
    });
    _loadCurrency();
  }

  @override
  void dispose() {
    title.dispose();
    description.dispose();
    goal.dispose();
    alias.dispose();
    currencyInput.dispose();
    super.dispose();
  }

  Future<void> save() async {
    final l = AppLocalizations(context.read<AppState>().locale);
    if (title.text.trim().length < 5) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
            content: Text('Add a request title of at least 5 characters.')),
      );
      return;
    }
    if (description.text.trim().length < 20) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
            content:
                Text('Describe the support needed in at least 20 characters.')),
      );
      return;
    }
    if (!countryEnabled) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
            content: Text('Requests are currently unavailable in $country.')),
      );
      return;
    }
    if (currencyInput.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
            content: Text('Your local currency could not be loaded.')),
      );
      return;
    }
    if (category == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
            content: Text(postingForSomeoneElse
                ? l.get('choose_their_group_browse')
                : 'Choose the group that describes you.')),
      );
      return;
    }
    final amount = double.tryParse(goal.text.trim());
    if (amount == null || !amount.isFinite || amount <= 0) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Enter a valid amount.')),
      );
      return;
    }

    setState(() => busy = true);
    try {
      await context.read<AppState>().api.createCase({
        'title': title.text.trim(),
        'description': description.text.trim(),
        'category': category!,
        'goalMinor': toMinorUnits(amount, currencyInput.text),
        'currency': currencyInput.text.trim().toUpperCase(),
        'countryCode': country,
        // When posting for another person, the publisher is the contact point
        // for helpers. Keep the recipient's identity out of the public request.
        'publicIdentityMode': postingForSomeoneElse
            ? 'ANONYMOUS'
            : anonymous
                ? (alias.text.trim().isEmpty ? 'ANONYMOUS' : 'ALIAS')
                : 'REAL_NAME',
        'publicDisplayName':
            !postingForSomeoneElse && anonymous && alias.text.trim().isNotEmpty
                ? alias.text.trim()
                : null,
      });
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
              content: Text(postingForSomeoneElse
                  ? 'The request is now visible to helpers.'
                  : 'Your request is now visible to helpers.')),
        );
        Navigator.pop(context);
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(e.toString().replaceFirst('Exception: ', ''))),
        );
      }
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations(context.watch<AppState>().locale);
    return Scaffold(
      appBar: AppBar(
          title: Text(postingForSomeoneElse
              ? l.get('post_for_someone')
              : l.get('post_request'))),
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 680),
            child: ListView(
              keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
              padding: EdgeInsets.fromLTRB(
                16,
                16,
                16,
                MediaQuery.viewInsetsOf(context).bottom + 32,
              ),
              children: [
                SegmentedButton<bool>(
                  segments: [
                    ButtonSegment(value: false, label: Text(l.get('for_me'))),
                    ButtonSegment(
                        value: true, label: Text(l.get('for_someone_else'))),
                  ],
                  selected: {postingForSomeoneElse},
                  onSelectionChanged: busy
                      ? null
                      : (selection) {
                          final value = selection.first;
                          final user = context.read<AppState>().user;
                          final savedGroup = user?['supportGroup']?.toString();
                          setState(() {
                            postingForSomeoneElse = value;
                            category = value
                                ? null
                                : caseCategoryLabels.containsKey(savedGroup)
                                    ? savedGroup
                                    : null;
                            anonymous = value;
                            alias.clear();
                            if (!value) {
                              final identityMode =
                                  user?['publicIdentityMode']?.toString();
                              anonymous = identityMode == 'ANONYMOUS' ||
                                  identityMode == 'ALIAS';
                              alias.text =
                                  user?['publicAlias']?.toString() ?? '';
                            }
                          });
                        },
                ),
                const SizedBox(height: 16),
                if (postingForSomeoneElse) ...[
                  Card(
                    color: orange.withValues(alpha: .08),
                    child: Padding(
                      padding: const EdgeInsets.all(16),
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Icon(Icons.chat_bubble_outline, color: orange),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  l.get('identity_private'),
                                  style: const TextStyle(
                                      fontWeight: FontWeight.w800),
                                ),
                                const SizedBox(height: 4),
                                Text(
                                  l.get('helpers_contact_poster'),
                                  style: TextStyle(
                                    color: Theme.of(context)
                                        .colorScheme
                                        .onSurfaceVariant,
                                    height: 1.35,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 12),
                ],
                DropdownButtonFormField<String>(
                  initialValue:
                      countryOptions.any((item) => item['code'] == country)
                          ? country
                          : null,
                  isExpanded: true,
                  items: countryOptions.map((item) {
                    final code = item['code'].toString();
                    final localCurrency = item['currency']?.toString() ?? '';
                    return DropdownMenuItem(
                      value: code,
                      child: Text(
                        '${item['name']} ($code)${localCurrency.isEmpty ? '' : ' · $localCurrency'}',
                        overflow: TextOverflow.ellipsis,
                      ),
                    );
                  }).toList(),
                  onChanged: busy ? null : _selectCountry,
                  decoration: const InputDecoration(
                    labelText: 'Country for this request',
                    prefixIcon: Icon(Icons.public_outlined),
                  ),
                ),
                if (!countryEnabled)
                  Padding(
                    padding: const EdgeInsets.only(top: 6),
                    child: Text(
                      'Requests are currently unavailable in $country.',
                      style:
                          TextStyle(color: Theme.of(context).colorScheme.error),
                    ),
                  ),
                if (currencies.isEmpty && countryEnabled)
                  const Padding(
                    padding: EdgeInsets.only(top: 6),
                    child: Text(
                        'No request currency is configured for this country.'),
                  ),
                ListTile(
                  contentPadding: EdgeInsets.zero,
                  leading: const Icon(Icons.currency_exchange, color: orange),
                  title: Text(
                    currencyInput.text.isEmpty
                        ? 'Request currency unavailable'
                        : 'Request currency: ${currencyInput.text}',
                    style: const TextStyle(fontWeight: FontWeight.w800),
                  ),
                  subtitle: const Text(
                      'Amounts stay in the currency selected for this country.'),
                ),
                if (currencies.length > 1)
                  DropdownButtonFormField<String>(
                    initialValue: currencies.contains(currencyInput.text)
                        ? currencyInput.text
                        : currencies.first,
                    isExpanded: true,
                    items: currencies
                        .map((code) =>
                            DropdownMenuItem(value: code, child: Text(code)))
                        .toList(),
                    onChanged: busy
                        ? null
                        : (value) {
                            if (value != null) {
                              setState(() => currencyInput.text = value);
                            }
                          },
                    decoration: const InputDecoration(
                        labelText: 'Request currency',
                        prefixIcon: Icon(Icons.currency_exchange)),
                  ),
                const SizedBox(height: 8),
                DropdownButtonFormField<String>(
                  initialValue: category,
                  isExpanded: true,
                  items: caseCategoryLabels.entries
                      .map((entry) => DropdownMenuItem(
                            value: entry.key,
                            child: Text(l.category(entry.key),
                                overflow: TextOverflow.ellipsis),
                          ))
                      .toList(),
                  onChanged: busy
                      ? null
                      : (value) {
                          if (value != null) {
                            setState(() => category = value);
                          }
                        },
                  decoration: InputDecoration(
                    labelText: l.get(postingForSomeoneElse
                        ? 'their_support_group'
                        : 'your_support_group'),
                    helperText: postingForSomeoneElse
                        ? l.get('choose_their_group_browse')
                        : l.get('choose_group_browse'),
                  ),
                ),
                const SizedBox(height: 8),
                const SizedBox(height: 18),
                TextField(
                  controller: title,
                  enabled: !busy,
                  textCapitalization: TextCapitalization.sentences,
                  maxLength: 100,
                  decoration: const InputDecoration(
                    labelText: 'Request title',
                    hintText: 'What support is needed?',
                    prefixIcon: Icon(Icons.title),
                  ),
                ),
                TextField(
                  controller: description,
                  enabled: !busy,
                  textCapitalization: TextCapitalization.sentences,
                  minLines: 3,
                  maxLines: 6,
                  maxLength: 2000,
                  decoration: const InputDecoration(
                    labelText: 'Tell helpers more',
                    hintText:
                        'Explain what the support is for and how it will help.',
                    helperText:
                        'Visible to helpers. Do not include passwords, account numbers, or exact addresses.',
                    alignLabelWithHint: true,
                    prefixIcon: Icon(Icons.notes_outlined),
                  ),
                ),
                const SizedBox(height: 8),
                TextField(
                  controller: goal,
                  enabled: !busy,
                  keyboardType:
                      const TextInputType.numberWithOptions(decimal: true),
                  inputFormatters: [
                    FilteringTextInputFormatter.allow(RegExp(
                        '^\\d*\\.?\\d{0,${currencyMinorDigits(currencyInput.text)}}'))
                  ],
                  decoration: InputDecoration(
                    labelText: l.get(postingForSomeoneElse
                        ? 'amount_they_seek'
                        : 'amount_you_seek'),
                    hintText: 'e.g. 5000',
                    prefixText: '${currencyInput.text} ',
                    prefixIcon: const Icon(Icons.payments_outlined),
                  ),
                ),
                const SizedBox(height: 8),
                if (!postingForSomeoneElse)
                  SwitchListTile.adaptive(
                    contentPadding: EdgeInsets.zero,
                    title: Text(
                      postingForSomeoneElse
                          ? 'Keep their identity private'
                          : 'Show me anonymously',
                      style: const TextStyle(fontWeight: FontWeight.w800),
                    ),
                    subtitle: Text(postingForSomeoneElse
                        ? 'Helpers see the optional display name below, not their account details.'
                        : 'Helpers see your alias or “Anonymous”. Your account stays private.'),
                    value: anonymous,
                    onChanged: busy
                        ? null
                        : (value) => setState(() => anonymous = value),
                  ),
                if (!postingForSomeoneElse && anonymous)
                  TextField(
                    controller: alias,
                    enabled: !busy,
                    maxLength: 40,
                    decoration: InputDecoration(
                      labelText: postingForSomeoneElse
                          ? 'Display name (optional)'
                          : 'Public alias (optional)',
                      hintText: postingForSomeoneElse
                          ? 'e.g. Someone in my community'
                          : null,
                      prefixIcon: const Icon(Icons.visibility_off_outlined),
                    ),
                  ),
                const SizedBox(height: 24),
                FilledButton(
                  onPressed: busy ? null : save,
                  style: FilledButton.styleFrom(
                    backgroundColor: orange,
                    padding: const EdgeInsets.all(16),
                  ),
                  child: Text(busy
                      ? l.get('posting')
                      : postingForSomeoneElse
                          ? l.get('post_for_them')
                          : l.get('post_request_action')),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
