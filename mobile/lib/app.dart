import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'core/theme/app_theme.dart';
import 'providers/sync_provider.dart';
import 'providers/theme_provider.dart';
import 'routes/app_router.dart';

class FoodBillXApp extends ConsumerStatefulWidget {
  const FoodBillXApp({super.key});

  @override
  ConsumerState<FoodBillXApp> createState() => _FoodBillXAppState();
}

class _FoodBillXAppState extends ConsumerState<FoodBillXApp>
    with WidgetsBindingObserver {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      ref.read(syncProvider.notifier).autoSyncIfOnline();
    }
  }

  @override
  Widget build(BuildContext context) {
    final router = ref.watch(routerProvider);
    final themeMode = ref.watch(themeProvider);
    final themeData = AppTheme.getTheme(themeMode);

    return MaterialApp.router(
      title: 'HMB Bills',
      debugShowCheckedModeBanner: false,
      theme: themeData,
      darkTheme: themeData,
      themeMode: ThemeMode.dark, // Always use the explicitly-selected theme
      routerConfig: router,
    );
  }
}
