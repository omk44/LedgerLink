import React, { createContext, useContext, useEffect, useState } from 'react';

export type LangCode = 'en-IN' | 'hi-IN' | 'gu-IN';

const translations: Record<LangCode, Record<string, string>> = {
  'en-IN': {
    appName: 'LedgerLink',
    tagline: 'Digital Khata Pro',
    dashboard: 'Dashboard',
    scanAndTransact: 'Scan & Transact',
    customers: 'Customers',
    products: 'Products',
    festivalsAndOffers: 'Festivals & Offers',
    manageAdmins: 'Manage Admins',
    profileAndShop: 'Profile & Shop',
    signOut: 'Sign Out',
    activeShop: 'Active Shop',
    businessDashboard: 'Business Dashboard',
    dashboardSubtitle: 'Real-time overview of customer credit, sales, and collections',
    applyFilter: 'Apply Filter',
    outstandingCredit: 'Outstanding Credit',
    totalCustomers: 'Total Customers',
    catalogProducts: 'Catalog Products',
    salesInPeriod: 'Sales in Period',
    paymentsCollected: 'Payments Collected',
    topCreditCustomers: 'Top Credit Customers',
    allCustomersWithCredit: 'All Customers Credit',
    activeInPeriod: 'Active in Period',
    allTransactions: 'All Transactions',
    allPayments: 'All Payments',
    quickActions: 'Quick Actions',
    recoveryRate: 'Recovery Ratio',
    cashflowPulse: 'Sales vs Collections',
    addCustomer: 'Add Customer',
    addProduct: 'Add Product',
    newFestival: 'New Festival',
    addAdmin: 'Add Admin',
    scanQrTitle: 'Scan Customer QR Card',
    welcomeBack: 'Welcome back',
    signInSubtitle: 'Sign in as a Shop Owner or Staff Admin',
    forgotPassword: 'Forgot password?',
    registerYourShop: 'Register your shop',
    themeLabel: 'Theme',
    languageLabel: 'Language',
  },
  'hi-IN': {
    appName: 'LedgerLink',
    tagline: 'डिजिटल खाता प्रो',
    dashboard: 'डैशबोर्ड',
    scanAndTransact: 'स्कैन और लेनदेन',
    customers: 'ग्राहक',
    products: 'उत्पाद',
    festivalsAndOffers: 'त्योहार और ऑफर',
    manageAdmins: 'एडमिन प्रबंधन',
    profileAndShop: 'प्रोफ़ाइल और दुकान',
    signOut: 'लॉग आउट',
    activeShop: 'सक्रिय दुकान',
    businessDashboard: 'व्यापार डैशबोर्ड',
    dashboardSubtitle: 'ग्राहक उधार, बिक्री और वसूली का रीयल-टाइम विवरण',
    applyFilter: 'फ़िल्टर लागू करें',
    outstandingCredit: 'बकाया उधार',
    totalCustomers: 'कुल ग्राहक',
    catalogProducts: 'कुल उत्पाद',
    salesInPeriod: 'अवधि में बिक्री',
    paymentsCollected: 'प्राप्त भुगतान',
    topCreditCustomers: 'शीर्ष उधार ग्राहक',
    allCustomersWithCredit: 'सभी ग्राहक उधार',
    activeInPeriod: 'अवधि में सक्रिय',
    allTransactions: 'सभी लेनदेन',
    allPayments: 'सभी भुगतान',
    quickActions: 'त्वरित कार्य',
    recoveryRate: 'वसूली अनुपात',
    cashflowPulse: 'बिक्री बनाम वसूली',
    addCustomer: 'ग्राहक जोड़ें',
    addProduct: 'उत्पाद जोड़ें',
    newFestival: 'नया त्योहार',
    addAdmin: 'एडमिन जोड़ें',
    scanQrTitle: 'ग्राहक QR कार्ड स्कैन करें',
    welcomeBack: 'वापसी पर स्वागत है',
    signInSubtitle: 'शॉप ओनर या एडमिन के रूप में लॉग इन करें',
    forgotPassword: 'पासवर्ड भूल गए?',
    registerYourShop: 'अपनी दुकान रजिस्टर करें',
    themeLabel: 'थीम',
    languageLabel: 'भाषा',
  },
  'gu-IN': {
    appName: 'LedgerLink',
    tagline: 'ડિજિટલ ખાતા પ્રો',
    dashboard: 'ડેશબોર્ડ',
    scanAndTransact: 'સ્કેન અને વ્યવહાર',
    customers: 'ગ્રાહકો',
    products: 'ઉત્પાદનો',
    festivalsAndOffers: 'તહેવાર અને ઑફર',
    manageAdmins: 'એડમિન મેનેજમેન્ટ',
    profileAndShop: 'પ્રોફાઇલ અને દુકાન',
    signOut: 'લૉગ આઉટ',
    activeShop: 'સક્રિય દુકાન',
    businessDashboard: 'બિઝનેસ ડેશબોર્ડ',
    dashboardSubtitle: 'ગ્રાહક ઉધાર, વેચાણ અને વસૂલાતનો લાઇવ અહેવાલ',
    applyFilter: 'ફિલ્ટર લાગુ કરો',
    outstandingCredit: 'બાકી ઉધાર',
    totalCustomers: 'કુલ ગ્રાહકો',
    catalogProducts: 'કુલ ઉત્પાદનો',
    salesInPeriod: 'સમયગાળામાં વેચાણ',
    paymentsCollected: 'મળેલ ચુકવણી',
    topCreditCustomers: 'ટોચના ઉધાર ગ્રાહકો',
    allCustomersWithCredit: 'બધા ગ્રાહકોનું ઉધાર',
    activeInPeriod: 'સમયગાળામાં સક્રિય',
    allTransactions: 'બધા વ્યવહારો',
    allPayments: 'બધી ચુકવણીઓ',
    quickActions: 'ઝડપી ક્રિયાઓ',
    recoveryRate: 'વસૂલાત દર',
    cashflowPulse: 'વેચાણ વિરુદ્ધ વસૂલાત',
    addCustomer: 'ગ્રાહક ઉમેરો',
    addProduct: 'ઉત્પાદન ઉમેરો',
    newFestival: 'નવો તહેવાર',
    addAdmin: 'એડમિન ઉમેરો',
    scanQrTitle: 'ગ્રાહક QR કાર્ડ સ્કેન કરો',
    welcomeBack: 'ફરી સ્વાગત છે',
    signInSubtitle: 'શોપ ઓનર અથવા એડમિન તરીકે લૉગ ઇન કરો',
    forgotPassword: 'પાસવર્ડ ભૂલી ગયા?',
    registerYourShop: 'તમારી દુકાન રજીસ્ટર કરો',
    themeLabel: 'થીમ',
    languageLabel: 'ભાષા',
  },
};

interface LanguageContextValue {
  lang: LangCode;
  setLang: (lang: LangCode) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<LangCode>(() => {
    const saved = localStorage.getItem('ledgerlink_lang') as LangCode | null;
    return saved && saved in translations ? saved : 'en-IN';
  });

  useEffect(() => {
    localStorage.setItem('ledgerlink_lang', lang);
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = (code: LangCode) => setLangState(code);
  const t = (key: string) => translations[lang]?.[key] ?? translations['en-IN'][key] ?? key;

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
