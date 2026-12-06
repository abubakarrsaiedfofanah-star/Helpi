import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:image_picker/image_picker.dart';
import 'package:provider/provider.dart';
import '../core/app_state.dart';
import '../core/case_categories.dart';
import '../core/theme.dart';
import '../core/localization.dart';
import 'security_screen.dart';
import 'my_help_screen.dart';

class ProfileScreen extends StatelessWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext c) {
    final s = c.watch<AppState>();
    final l = AppLocalizations(s.locale);
    final u = s.user;
    final name = s.displayName;
    final identityMode = u?['publicIdentityMode']?.toString();
    final isAnonymous = identityMode == 'ANONYMOUS';
    final identityLabel = switch (identityMode) {
      'ANONYMOUS' => l.get('anonymous_profile'),
      'ALIAS' => l.get('public_alias'),
      _ => l.get('personal_profile'),
    };
    final email = (u?['email'] ?? '').toString();
    final initials = name
        .trim()
        .split(RegExp(r'\s+'))
        .where((part) => part.isNotEmpty)
        .take(2)
        .map((part) => part[0].toUpperCase())
        .join();
    final compact = MediaQuery.sizeOf(c).width < 380;
    return Scaffold(
      appBar: AppBar(title: Text(l.get('profile')), actions: [
        IconButton(
            tooltip: 'Security settings',
            icon: const Icon(Icons.settings_outlined),
            onPressed: () => Navigator.push(
                c, MaterialPageRoute(builder: (_) => const SecurityScreen())))
      ]),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
                color: navy, borderRadius: BorderRadius.circular(24)),
            child: LayoutBuilder(
              builder: (context, constraints) {
                final details = Column(
                  crossAxisAlignment: compact
                      ? CrossAxisAlignment.center
                      : CrossAxisAlignment.start,
                  children: [
                    Text(name,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        textAlign: compact ? TextAlign.center : TextAlign.start,
                        style: const TextStyle(
                            color: Colors.white,
                            fontSize: 21,
                            fontWeight: FontWeight.w900)),
                    const SizedBox(height: 3),
                    Wrap(
                      alignment:
                          compact ? WrapAlignment.center : WrapAlignment.start,
                      crossAxisAlignment: WrapCrossAlignment.center,
                      spacing: 5,
                      children: [
                        Icon(
                            isAnonymous
                                ? Icons.visibility_off_outlined
                                : Icons.person_outline,
                            size: 15,
                            color: Colors.white70),
                        Text(identityLabel,
                            style: const TextStyle(
                                color: Colors.white70,
                                fontWeight: FontWeight.bold,
                                fontSize: 13)),
                      ],
                    ),
                    if (caseCategoryLabels
                        .containsKey(u?['supportGroup']?.toString())) ...[
                      const SizedBox(height: 5),
                      Text(
                        l.category(u!['supportGroup'].toString()),
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        textAlign: compact ? TextAlign.center : TextAlign.start,
                        style: const TextStyle(
                            color: Colors.white70, fontSize: 12),
                      ),
                    ],
                    if (!isAnonymous && email.isNotEmpty) ...[
                      const SizedBox(height: 4),
                      Text(email,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          textAlign:
                              compact ? TextAlign.center : TextAlign.start,
                          style: const TextStyle(
                              color: Colors.white70, fontSize: 12)),
                    ],
                  ],
                );
                final avatar = CircleAvatar(
                    radius: 32,
                    backgroundColor: orange,
                    foregroundImage: !isAnonymous && u?['profilePhotoUrl'] != null
                        ? NetworkImage(u!['profilePhotoUrl'].toString())
                        : null,
                    child: Text(initials,
                        style: const TextStyle(
                            color: Colors.white,
                            fontSize: 22,
                            fontWeight: FontWeight.w900)));
                if (compact) {
                  return Column(
                    children: [
                      avatar,
                      const SizedBox(height: 12),
                      SizedBox(width: constraints.maxWidth, child: details),
                    ],
                  );
                }
                return Row(
                  children: [
                    avatar,
                    const SizedBox(width: 16),
                    Expanded(child: details),
                  ],
                );
              },
            ),
          ),
          const SizedBox(height: 16),
          Card(
            margin: const EdgeInsets.only(bottom: 10),
            child: ListTile(
              leading: const CircleAvatar(
                backgroundColor: Color(0xFFFFF1E6),
                foregroundColor: orange,
                child: Icon(Icons.edit_outlined),
              ),
              title: const Text('Edit profile', style: TextStyle(fontWeight: FontWeight.w800)),
              subtitle: const Text('Update your name, public identity, and profile photo.'),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => Navigator.push(
                c,
                MaterialPageRoute(builder: (_) => const EditProfileScreen()),
              ),
            ),
          ),
          Card(
            margin: const EdgeInsets.only(bottom: 10),
            child: SwitchListTile(
              secondary: CircleAvatar(
                  backgroundColor: orange.withValues(alpha: .12),
                  foregroundColor: orange,
                  child: const Icon(Icons.dark_mode_outlined)),
              title: Text(l.get('dark_mode'),
                  style: const TextStyle(fontWeight: FontWeight.w800)),
              subtitle: Text(l.get('appearance_hint'),
                  style: const TextStyle(fontSize: 12)),
              value: s.isDarkMode,
              onChanged: (_) => s.toggleTheme(),
            ),
          ),
          Card(
            margin: const EdgeInsets.only(bottom: 10),
            child: LayoutBuilder(
              builder: (context, constraints) {
                final languagePicker = DropdownButton<String>(
                  value: s.locale,
                  underline: const SizedBox(),
                  items: AppLocalizations.supportedLanguages.entries
                      .map((entry) => DropdownMenuItem(
                            value: entry.key,
                            child: Text(entry.value),
                          ))
                      .toList(),
                  onChanged: (v) {
                    if (v != null) s.setLocale(v);
                  },
                  isExpanded: true,
                );
                final languageText = Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(l.get('language'),
                        style: const TextStyle(fontWeight: FontWeight.w800)),
                    Text(l.get('current_language', {
                      'language':
                          AppLocalizations.supportedLanguages[s.locale] ??
                              AppLocalizations.supportedLanguages['en']!,
                    })),
                  ],
                );

                if (constraints.maxWidth < 350) {
                  return Padding(
                    padding: const EdgeInsets.fromLTRB(16, 12, 16, 10),
                    child: Row(
                      children: [
                        const CircleAvatar(
                            backgroundColor: Color(0xFFE3F2FD),
                            foregroundColor: Colors.blue,
                            child: Icon(Icons.language)),
                        const SizedBox(width: 12),
                        Expanded(child: languageText),
                        const SizedBox(width: 8),
                        SizedBox(width: 100, child: languagePicker),
                      ],
                    ),
                  );
                }

                return ListTile(
                  leading: const CircleAvatar(
                      backgroundColor: Color(0xFFE3F2FD),
                      foregroundColor: Colors.blue,
                      child: Icon(Icons.language)),
                  title: Text(l.get('language'),
                      style: const TextStyle(fontWeight: FontWeight.w800)),
                  subtitle: Text(l.get('current_language', {
                    'language': AppLocalizations.supportedLanguages[s.locale] ??
                        AppLocalizations.supportedLanguages['en']!,
                  })),
                  trailing: SizedBox(width: 108, child: languagePicker),
                );
              },
            ),
          ),
          _item(c, Icons.folder_open, l.get('my_requests'),
              l.get('view_requests'), const MyHelpScreen()),
          _item(c, Icons.settings_outlined, l.get('security'),
              l.get('account_privacy'), const SecurityScreen()),
          const SizedBox(height: 20),
          FilledButton.tonalIcon(
            onPressed: () => s.logout(),
            icon: const Icon(Icons.logout),
            label: Text(l.get('sign_out')),
          ),
        ],
      ),
    );
  }

  Widget _item(
          BuildContext c, IconData icon, String title, String sub, Widget page,
          {Color? color}) =>
      Card(
        margin: const EdgeInsets.only(bottom: 10),
        child: ListTile(
          contentPadding:
              const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
          leading: CircleAvatar(
              backgroundColor: (color ?? orange).withValues(alpha: .12),
              foregroundColor: color ?? orange,
              child: Icon(icon)),
          title: Text(title,
              style: TextStyle(fontWeight: FontWeight.w800, color: color)),
          subtitle: Text(sub, style: const TextStyle(fontSize: 12)),
          trailing: const Icon(Icons.chevron_right),
          onTap: () =>
              Navigator.push(c, MaterialPageRoute(builder: (_) => page)),
        ),
      );
}

class EditProfileScreen extends StatefulWidget {
  const EditProfileScreen({super.key});

  @override
  State<EditProfileScreen> createState() => _EditProfileScreenState();
}

class _EditProfileScreenState extends State<EditProfileScreen> {
  final _name = TextEditingController();
  final _alias = TextEditingController();
  XFile? _photo;
  Uint8List? _bytes;
  bool _anonymous = false;
  bool _removePhoto = false;
  bool _saving = false;
  String _countryCode = 'KE';
  List<Map<String,dynamic>> _countries = const [];

  @override
  void initState() {
    super.initState();
    final user = context.read<AppState>().user ?? {};
    _name.text = user['name']?.toString() ?? '';
    _alias.text = user['publicAlias']?.toString() ?? '';
    _anonymous = user['publicIdentityMode'] == 'ANONYMOUS';
    _countryCode = user['countryCode']?.toString().toUpperCase() ?? 'KE';
    _loadCountries();
  }

  Future<void> _loadCountries() async {
    try {
      final data=jsonDecode(await rootBundle.loadString('lib/data/countries.json')) as List;
      if(mounted) setState(()=>_countries=data.whereType<Map>().map((x)=>Map<String,dynamic>.from(x)).where((item)=>RegExp(r'^[A-Z]{3}$').hasMatch(item['currency']?.toString().toUpperCase() ?? '')).toList());
    } catch (_) { }
  }

  @override
  void dispose() {
    _name.dispose();
    _alias.dispose();
    super.dispose();
  }

  Future<void> _pick(ImageSource source) async {
    try {
      final photo = await ImagePicker().pickImage(
        source: source, maxWidth: 360, maxHeight: 360, imageQuality: 55,
      );
      if (photo == null || !mounted) return;
      final bytes = await photo.readAsBytes();
      if (!mounted) return;
      if (bytes.length > 48 * 1024) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('Choose a smaller image. Profile photos must be under 48 KB.'),
        ));
        return;
      }
      setState(() { _photo = photo; _bytes = bytes; _removePhoto = false; });
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('Could not open the camera or photo library. Check permissions.'),
        ));
      }
    }
  }

  String _mimeType(String name) => switch (name.split('.').last.toLowerCase()) {
        'png' => 'image/png', 'webp' => 'image/webp', _ => 'image/jpeg',
      };

  Future<void> _save() async {
    if (_name.text.trim().length < 2) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Enter a name with at least 2 characters.')));
      return;
    }
    setState(() => _saving = true);
    final appState = context.read<AppState>();
    final changes = <String, dynamic>{
      'name': _name.text.trim(),
      'countryCode': _countryCode,
      'anonymousPublic': _anonymous,
      'publicAlias': _anonymous ? _alias.text.trim() : '',
      if (_removePhoto || _anonymous) 'removeProfilePhoto': true,
      if (!_anonymous && _photo != null) ...{
        'profilePhotoBase64': base64Encode(await _photo!.readAsBytes()),
        'profilePhotoMimeType': _mimeType(_photo!.name),
      },
    };
    final error = await appState.updateProfile(changes);
    if (!mounted) return;
    setState(() => _saving = false);
    if (error != null) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(error)));
      return;
    }
    Navigator.pop(context);
  }

  @override
  Widget build(BuildContext context) {
    final state = context.watch<AppState>();
    final user = state.user ?? {};
    final currentPhotoUrl = !_anonymous && !_removePhoto && _bytes == null
        ? user['profilePhotoUrl']?.toString() : null;
    return Scaffold(
      appBar: AppBar(title: const Text('Edit profile')),
      body: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 620),
          child: ListView(
            padding: const EdgeInsets.all(20),
            children: [
              Center(child: CircleAvatar(
                radius: 48,
                backgroundColor: orange.withValues(alpha: .14),
                foregroundImage: currentPhotoUrl == null ? null : NetworkImage(currentPhotoUrl),
                child: _bytes != null
                    ? ClipOval(child: Image.memory(_bytes!, width: 96, height: 96, fit: BoxFit.cover))
                    : currentPhotoUrl == null ? const Icon(Icons.person_outline, size: 42, color: orange) : null,
              )),
              const SizedBox(height: 8),
              if (!_anonymous) Wrap(
                alignment: WrapAlignment.center,
                spacing: 8,
                children: [
                  OutlinedButton.icon(onPressed: _saving ? null : () => _pick(ImageSource.camera), icon: const Icon(Icons.photo_camera_outlined), label: const Text('Take photo')),
                  OutlinedButton.icon(onPressed: _saving ? null : () => _pick(ImageSource.gallery), icon: const Icon(Icons.photo_library_outlined), label: Text(_photo == null ? 'Choose photo' : 'Change photo')),
                  if (currentPhotoUrl != null || _photo != null)
                    TextButton.icon(onPressed: _saving ? null : () => setState(() { _photo = null; _bytes = null; _removePhoto = true; }), icon: const Icon(Icons.delete_outline), label: const Text('Remove')),
                ],
              ) else const Padding(
                padding: EdgeInsets.symmetric(vertical: 8),
                child: Text('Anonymous profiles do not show a photo publicly.', textAlign: TextAlign.center),
              ),
              const SizedBox(height: 16),
              TextField(controller: _name, enabled: !_saving, textCapitalization: TextCapitalization.words, decoration: const InputDecoration(labelText: 'Name', prefixIcon: Icon(Icons.person_outline))),
              const SizedBox(height: 12),
              DropdownButtonFormField<String>(
                initialValue: _countries.any((item)=>item['code']==_countryCode) ? _countryCode : null,
                isExpanded:true,
                items:_countries.map((item)=>DropdownMenuItem<String>(value:item['code'].toString(),child:Text('${item['name']} · ${item['currency'] ?? 'Currency unavailable'}',overflow:TextOverflow.ellipsis))).toList(),
                onChanged:_saving||_countries.isEmpty?null:(value){if(value!=null)setState(()=>_countryCode=value);},
                decoration:const InputDecoration(labelText:'Country and local currency',prefixIcon:Icon(Icons.public_outlined)),
              ),
              const SizedBox(height: 12),
              SwitchListTile.adaptive(
                contentPadding: EdgeInsets.zero,
                title: const Text('Use an anonymous public profile', style: TextStyle(fontWeight: FontWeight.w700)),
                subtitle: const Text('Your name and photo will not be shown publicly.'),
                value: _anonymous,
                onChanged: _saving ? null : (value) => setState(() => _anonymous = value),
              ),
              if (_anonymous) ...[
                const SizedBox(height: 8),
                TextField(controller: _alias, enabled: !_saving, maxLength: 40, textCapitalization: TextCapitalization.words, decoration: const InputDecoration(labelText: 'Public alias (optional)', prefixIcon: Icon(Icons.visibility_off_outlined))),
              ],
              const SizedBox(height: 18),
              FilledButton.icon(
                onPressed: _saving ? null : _save,
                icon: _saving ? const SizedBox.square(dimension: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white)) : const Icon(Icons.save_outlined),
                label: Text(_saving ? 'Saving…' : 'Save changes'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
