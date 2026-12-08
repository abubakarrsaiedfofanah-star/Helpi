import 'dart:async';
import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../core/app_state.dart';
import '../core/theme.dart';
import '../core/money.dart';

class CurrencyConverterScreen extends StatefulWidget {
  const CurrencyConverterScreen({super.key});

  @override
  State<CurrencyConverterScreen> createState() =>
      _CurrencyConverterScreenState();
}

class _CurrencyConverterScreenState extends State<CurrencyConverterScreen> {
  final TextEditingController _amountController =
      TextEditingController(text: '1000');
  String _fromCurrency = 'KES';
  String _toCurrency = 'USD';
  double? _liveConverted;
  double? _liveRate;
  String _source = 'local';
  String? _rateDate;
  bool _loading = false;
  List<String> _currencies = const ['KES', 'USD'];
  String? _conversionError;
  Timer? _debounce;
  int _requestNumber = 0;

  @override
  void initState() {
    super.initState();
    _loadCurrencies();
    _fetchConversion();
  }

  Future<void> _loadCurrencies() async {
    try {
      final countries =
          jsonDecode(await rootBundle.loadString('lib/data/countries.json'))
              as List;
      final codes = countries
          .whereType<Map>()
          .map((item) => item['currency']?.toString().toUpperCase() ?? '')
          .where((code) => RegExp(r'^[A-Z]{3}$').hasMatch(code))
          .toSet()
          .toList()
        ..sort();
      if (!mounted || codes.isEmpty) return;
      final state = context.read<AppState>();
      final homeCountry = countries.whereType<Map>().cast<Map>().firstWhere(
          (item) => item['code'] == state.user?['countryCode'],
          orElse: () => {});
      final home = homeCountry['currency']?.toString().toUpperCase() ?? '';
      setState(() {
        _currencies = codes;
        if (codes.contains(home)) _fromCurrency = home;
        if (!codes.contains(_toCurrency)) _toCurrency = codes.first;
      });
      _fetchConversion();
    } catch (_) {}
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _amountController.dispose();
    super.dispose();
  }

  Future<void> _fetchConversion() async {
    final amount = double.tryParse(_amountController.text) ?? 0.0;
    final request = ++_requestNumber;
    if (amount <= 0) {
      if (mounted) {
        setState(() {
          _loading = false;
          _conversionError = 'Enter an amount greater than zero.';
          _liveConverted = null;
          _liveRate = null;
        });
      }
      return;
    }
    setState(() {
      _loading = true;
      _conversionError = null;
    });
    try {
      final api = context.read<AppState>().api;
      final res = await api.convertCurrency(amount, _fromCurrency, _toCurrency);
      if (mounted && request == _requestNumber) {
        setState(() {
          _liveConverted = (res['converted'] as num?)?.toDouble();
          _liveRate = (res['rate'] as num?)?.toDouble();
          _source = res['source']?.toString() ?? 'Live FX provider';
          _rateDate = res['rateDate']?.toString();
          _conversionError = null;
          _loading = false;
        });
      }
    } catch (_) {
      if (mounted && request == _requestNumber) {
        setState(() {
          _liveConverted = null;
          _liveRate = null;
          _source = 'Unavailable';
          _rateDate = null;
          _conversionError =
              'Daily exchange rates are unavailable right now. Check your connection and try again.';
          _loading = false;
        });
      }
    }
  }

  void _queueConversion() {
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 350), _fetchConversion);
  }

  @override
  Widget build(BuildContext context) {
    final result = _liveConverted;
    final rate = _liveRate;

    return Scaffold(
      appBar: AppBar(title: const Text('Currency Converter & FX')),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
                gradient: const LinearGradient(colors: [orange, orangeDark]),
                borderRadius: BorderRadius.circular(24)),
            child: const Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('MULTI-CURRENCY FINANCIAL SUPPORT',
                    style: TextStyle(
                        color: Colors.white70,
                        fontSize: 12,
                        fontWeight: FontWeight.w800)),
                SizedBox(height: 8),
                Text('Global Currency Exchange',
                    style: TextStyle(
                        color: Colors.white,
                        fontSize: 22,
                        fontWeight: FontWeight.w900)),
                SizedBox(height: 4),
                Text(
                    'Compare support amounts across supported currencies using daily reference rates.',
                    style: TextStyle(color: Colors.white70, fontSize: 13)),
              ],
            ),
          ),
          const SizedBox(height: 24),
          const Text('Amount', style: TextStyle(fontWeight: FontWeight.bold)),
          const SizedBox(height: 8),
          TextField(
            controller: _amountController,
            keyboardType: const TextInputType.numberWithOptions(decimal: true),
            onChanged: (_) {
              setState(() {});
              _queueConversion();
            },
            decoration: InputDecoration(
              border:
                  OutlineInputBorder(borderRadius: BorderRadius.circular(14)),
              hintText: 'Enter amount',
            ),
          ),
          const SizedBox(height: 20),
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text('From',
                        style: TextStyle(fontWeight: FontWeight.bold)),
                    const SizedBox(height: 8),
                    DropdownButtonFormField<String>(
                      initialValue: _currencies.contains(_fromCurrency)
                          ? _fromCurrency
                          : null,
                      decoration: InputDecoration(
                          border: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(14))),
                      items: _currencies
                          .map(
                              (k) => DropdownMenuItem(value: k, child: Text(k)))
                          .toList(),
                      onChanged: (v) {
                        if (v != null) {
                          setState(() => _fromCurrency = v);
                          _fetchConversion();
                        }
                      },
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 16),
              IconButton(
                padding: const EdgeInsets.only(top: 24),
                icon: const Icon(Icons.swap_horiz, size: 32, color: orange),
                onPressed: () {
                  HapticFeedback.lightImpact();
                  setState(() {
                    final temp = _fromCurrency;
                    _fromCurrency = _toCurrency;
                    _toCurrency = temp;
                  });
                  _fetchConversion();
                },
              ),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text('To',
                        style: TextStyle(fontWeight: FontWeight.bold)),
                    const SizedBox(height: 8),
                    DropdownButtonFormField<String>(
                      initialValue: _currencies.contains(_toCurrency)
                          ? _toCurrency
                          : null,
                      decoration: InputDecoration(
                          border: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(14))),
                      items: _currencies
                          .map(
                              (k) => DropdownMenuItem(value: k, child: Text(k)))
                          .toList(),
                      onChanged: (v) {
                        if (v != null) {
                          setState(() => _toCurrency = v);
                          _fetchConversion();
                        }
                      },
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 30),
          Container(
            padding: const EdgeInsets.all(24),
            decoration: BoxDecoration(
              color: Theme.of(context).cardColor,
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: Colors.grey.withValues(alpha: 0.2)),
              boxShadow: [
                BoxShadow(
                    color: Colors.black.withValues(alpha: 0.03),
                    blurRadius: 10,
                    offset: const Offset(0, 4))
              ],
            ),
            child: Column(
              children: [
                const Text('Converted Amount',
                    style: TextStyle(
                        color: Colors.grey, fontWeight: FontWeight.w600)),
                const SizedBox(height: 10),
                if (_loading)
                  const CircularProgressIndicator()
                else if (result != null)
                  Text(
                    '${result.toStringAsFixed(currencyMinorDigits(_toCurrency))} $_toCurrency',
                    style: const TextStyle(
                        fontSize: 32,
                        fontWeight: FontWeight.w900,
                        color: orange),
                  )
                else
                  Text(
                      _conversionError ??
                          'Choose currencies and enter an amount.',
                      textAlign: TextAlign.center,
                      style: const TextStyle(color: Colors.black54)),
                const SizedBox(height: 8),
                if (rate != null)
                  Text(
                      '1 $_fromCurrency = ${rate.toStringAsFixed(6)} $_toCurrency',
                      style: const TextStyle(fontSize: 12, color: Colors.grey)),
                const SizedBox(height: 4),
                Text(
                  'Rate source: $_source${_rateDate == null ? '' : ' · $_rateDate'}',
                  textAlign: TextAlign.center,
                  style: const TextStyle(fontSize: 10, color: Colors.black45),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
