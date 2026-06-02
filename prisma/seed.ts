import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

type ProductSeed = {
  name: string;
  sku: string;
  description: string;
  price: string;
  threshold: number;
  velocity: "high" | "medium" | "low";
};

type CreatedProduct = ProductSeed & {
  id: number;
  finalStock: number;
  openingStock: number;
  adjustment: number;
};

type SalePlan = {
  productIndex: number;
  quantitySold: number;
  createdAt: Date;
  notes: string;
};

const now = new Date();
const actors = ["system", "warehouse-admin", "inventory-manager", "operations-lead"];
const saleNotes = [
  "Corporate workstation rollout",
  "Department replacement order",
  "New employee onboarding kit",
  "IT service desk fulfillment",
  "Field team equipment request",
  "Conference room refresh",
  "Executive office setup",
  "Regional branch replenishment"
];
const stockReasons = [
  "New shipment arrived",
  "Warehouse reconciliation",
  "Cycle count correction",
  "Vendor backorder received",
  "Branch transfer completed",
  "Safety stock replenishment"
];

const products: ProductSeed[] = [
  { name: "Dell UltraSharp U2422H 24 inch Monitor", sku: "MON-DELL-U2422H", description: "24 inch FHD IPS office monitor with USB hub", price: "229.00", threshold: 12, velocity: "high" },
  { name: "Dell UltraSharp U2723QE 27 inch 4K Monitor", sku: "MON-DELL-U2723QE", description: "27 inch 4K USB-C productivity monitor", price: "589.00", threshold: 8, velocity: "medium" },
  { name: "HP E24 G5 FHD Monitor", sku: "MON-HP-E24G5", description: "24 inch FHD business monitor", price: "219.00", threshold: 10, velocity: "medium" },
  { name: "Lenovo ThinkVision T24i-30 Monitor", sku: "MON-LEN-T24I30", description: "24 inch ergonomic office monitor", price: "199.00", threshold: 12, velocity: "medium" },
  { name: "LG 27UP850-W 27 inch 4K Monitor", sku: "MON-LG-27UP850", description: "27 inch 4K USB-C monitor for creative teams", price: "449.00", threshold: 6, velocity: "low" },
  { name: "ASUS ProArt PA278QV Monitor", sku: "MON-ASUS-PA278QV", description: "27 inch QHD color accurate monitor", price: "319.00", threshold: 5, velocity: "low" },
  { name: "Dell Latitude 5440 Laptop", sku: "LAP-DELL-5440", description: "14 inch business laptop, Core i5, 16GB RAM", price: "1099.00", threshold: 7, velocity: "medium" },
  { name: "Dell Latitude 7440 Laptop", sku: "LAP-DELL-7440", description: "14 inch premium business laptop, Core i7", price: "1499.00", threshold: 5, velocity: "low" },
  { name: "HP EliteBook 840 G10 Laptop", sku: "LAP-HP-840G10", description: "14 inch enterprise laptop with 16GB RAM", price: "1299.00", threshold: 6, velocity: "medium" },
  { name: "Lenovo ThinkPad T14 Gen 4", sku: "LAP-LEN-T14G4", description: "14 inch enterprise ThinkPad laptop", price: "1349.00", threshold: 6, velocity: "medium" },
  { name: "Lenovo ThinkPad X1 Carbon Gen 11", sku: "LAP-LEN-X1C11", description: "Ultralight executive business laptop", price: "1799.00", threshold: 4, velocity: "low" },
  { name: "Apple MacBook Air 13 M2", sku: "LAP-APL-MBA13M2", description: "13 inch MacBook Air M2 for design and leadership teams", price: "1199.00", threshold: 4, velocity: "low" },
  { name: "Logitech MX Master 3S Mouse", sku: "PER-LOGI-MXM3S", description: "Premium ergonomic wireless productivity mouse", price: "99.99", threshold: 20, velocity: "high" },
  { name: "Logitech M720 Triathlon Mouse", sku: "PER-LOGI-M720", description: "Multi-device wireless office mouse", price: "39.99", threshold: 30, velocity: "high" },
  { name: "Microsoft Bluetooth Ergonomic Mouse", sku: "PER-MS-ERGO-MSE", description: "Bluetooth ergonomic mouse for daily office use", price: "49.99", threshold: 18, velocity: "medium" },
  { name: "Logitech MX Keys S Keyboard", sku: "PER-LOGI-MXKEYS", description: "Wireless illuminated productivity keyboard", price: "109.99", threshold: 18, velocity: "high" },
  { name: "Dell Premier Collaboration Keyboard KB900", sku: "PER-DELL-KB900", description: "Premium wireless keyboard with conferencing controls", price: "89.99", threshold: 10, velocity: "medium" },
  { name: "Microsoft Sculpt Ergonomic Keyboard", sku: "PER-MS-SCULPT-KB", description: "Ergonomic keyboard for workstation users", price: "79.99", threshold: 9, velocity: "low" },
  { name: "Logitech Brio 4K Webcam", sku: "AV-LOGI-BRIO4K", description: "4K webcam for meeting rooms and remote work", price: "179.00", threshold: 12, velocity: "high" },
  { name: "Logitech C920s HD Pro Webcam", sku: "AV-LOGI-C920S", description: "1080p business webcam with privacy shutter", price: "69.99", threshold: 20, velocity: "high" },
  { name: "Poly Studio P5 Webcam", sku: "AV-POLY-P5", description: "Professional USB webcam for hybrid meetings", price: "78.00", threshold: 10, velocity: "medium" },
  { name: "Poly Voyager 4320 UC Headset", sku: "AUD-POLY-V4320", description: "Wireless stereo headset for Teams and Zoom", price: "159.00", threshold: 18, velocity: "high" },
  { name: "Jabra Evolve2 65 Headset", sku: "AUD-JAB-EVOLVE2-65", description: "Wireless office headset with noise isolation", price: "189.00", threshold: 15, velocity: "high" },
  { name: "Logitech Zone Vibe Wireless Headset", sku: "AUD-LOGI-ZONEVIBE", description: "Lightweight wireless headset for office users", price: "119.00", threshold: 14, velocity: "medium" },
  { name: "Jabra Speak 510 Speakerphone", sku: "AUD-JAB-SPEAK510", description: "Portable USB and Bluetooth conference speaker", price: "129.00", threshold: 8, velocity: "medium" },
  { name: "Poly Sync 20 Speakerphone", sku: "AUD-POLY-SYNC20", description: "Personal conference speakerphone", price: "119.00", threshold: 7, velocity: "medium" },
  { name: "HP USB-C Dock G5", sku: "DOCK-HP-USBCG5", description: "Universal USB-C docking station for business laptops", price: "249.00", threshold: 18, velocity: "high" },
  { name: "Dell WD22TB4 Thunderbolt Dock", sku: "DOCK-DELL-WD22TB4", description: "Thunderbolt 4 dock for Latitude and Precision laptops", price: "329.00", threshold: 12, velocity: "high" },
  { name: "Lenovo ThinkPad Universal USB-C Dock", sku: "DOCK-LEN-USBC", description: "Universal USB-C dock for ThinkPad devices", price: "239.00", threshold: 12, velocity: "medium" },
  { name: "Anker PowerExpand USB-C Hub 8-in-1", sku: "ADP-ANKER-8IN1", description: "USB-C hub with HDMI, Ethernet, USB-A, and SD reader", price: "79.99", threshold: 24, velocity: "high" },
  { name: "Anker 555 USB-C Hub 8-in-1", sku: "ADP-ANKER-555", description: "Compact USB-C adapter hub for mobile workstations", price: "89.99", threshold: 18, velocity: "medium" },
  { name: "Belkin USB-C Multimedia Hub", sku: "ADP-BELKIN-MMHUB", description: "USB-C adapter with HDMI and network connectivity", price: "99.99", threshold: 10, velocity: "medium" },
  { name: "Samsung T7 Portable SSD 1TB", sku: "STO-SAM-T7-1TB", description: "Portable USB 3.2 SSD for field backups", price: "109.99", threshold: 16, velocity: "high" },
  { name: "Samsung T7 Shield SSD 2TB", sku: "STO-SAM-T7S-2TB", description: "Rugged portable SSD for media and field teams", price: "189.99", threshold: 8, velocity: "medium" },
  { name: "SanDisk Extreme Portable SSD 1TB", sku: "STO-SD-EXT-1TB", description: "Rugged portable SSD for secure file transfer", price: "119.99", threshold: 10, velocity: "medium" },
  { name: "Kingston DataTraveler Kyson 64GB", sku: "STO-KIN-KYSON64", description: "USB flash drive for service desk use", price: "9.99", threshold: 60, velocity: "high" },
  { name: "SanDisk Ultra Flair USB 128GB", sku: "STO-SD-FLAIR128", description: "High-speed USB flash drive", price: "16.99", threshold: 50, velocity: "high" },
  { name: "Seagate Expansion Desktop Drive 4TB", sku: "STO-SEA-EXP4TB", description: "External desktop hard drive for local backup", price: "119.99", threshold: 6, velocity: "low" },
  { name: "Western Digital My Passport 2TB", sku: "STO-WD-MYPASS2TB", description: "Portable hard drive for department storage", price: "84.99", threshold: 10, velocity: "medium" },
  { name: "Synology DiskStation DS923+", sku: "NAS-SYN-DS923P", description: "Four-bay NAS appliance for branch storage", price: "599.00", threshold: 3, velocity: "low" },
  { name: "Ubiquiti UniFi U6 Pro Access Point", sku: "NET-UBNT-U6PRO", description: "Wi-Fi 6 access point for office deployments", price: "159.00", threshold: 14, velocity: "high" },
  { name: "Ubiquiti UniFi U6 Lite Access Point", sku: "NET-UBNT-U6LITE", description: "Compact Wi-Fi 6 access point", price: "99.00", threshold: 18, velocity: "high" },
  { name: "Ubiquiti UniFi Switch 24 PoE", sku: "NET-UBNT-USW24POE", description: "24-port PoE managed switch", price: "379.00", threshold: 4, velocity: "medium" },
  { name: "Cisco CBS350 24-Port Managed Switch", sku: "NET-CISCO-CBS350-24", description: "24-port business managed switch", price: "429.00", threshold: 3, velocity: "low" },
  { name: "TP-Link Omada EAP660 HD Access Point", sku: "NET-TPL-EAP660HD", description: "High-density Wi-Fi 6 access point", price: "179.00", threshold: 6, velocity: "medium" },
  { name: "Netgear GS108 8-Port Gigabit Switch", sku: "NET-NG-GS108", description: "Unmanaged 8-port gigabit desktop switch", price: "39.99", threshold: 18, velocity: "high" },
  { name: "Netgear GS308E Smart Managed Plus Switch", sku: "NET-NG-GS308E", description: "8-port smart managed gigabit switch", price: "59.99", threshold: 12, velocity: "medium" },
  { name: "APC Back-UPS Pro 1500VA", sku: "PWR-APC-BR1500", description: "UPS battery backup for network closets", price: "239.00", threshold: 5, velocity: "medium" },
  { name: "APC Smart-UPS 1000VA", sku: "PWR-APC-SMT1000", description: "Line-interactive UPS for server rooms", price: "489.00", threshold: 3, velocity: "low" },
  { name: "CyberPower CP1500PFCLCD UPS", sku: "PWR-CYB-1500PFC", description: "Pure sine wave UPS for workstations", price: "219.00", threshold: 5, velocity: "low" },
  { name: "Anker 735 USB-C Charger 65W", sku: "PWR-ANKER-735-65W", description: "Compact GaN charger for laptop and mobile devices", price: "59.99", threshold: 30, velocity: "high" },
  { name: "Dell 65W USB-C AC Adapter", sku: "PWR-DELL-65W-USBC", description: "Replacement USB-C laptop power adapter", price: "49.99", threshold: 26, velocity: "high" },
  { name: "HP 65W USB-C Laptop Charger", sku: "PWR-HP-65W-USBC", description: "Replacement USB-C charger for HP laptops", price: "54.99", threshold: 20, velocity: "medium" },
  { name: "Lenovo 65W USB-C AC Adapter", sku: "PWR-LEN-65W-USBC", description: "Replacement ThinkPad USB-C power adapter", price: "49.99", threshold: 22, velocity: "high" },
  { name: "Belkin BoostCharge 20W USB-C Charger", sku: "MOB-BELKIN-20W", description: "USB-C wall charger for phones and tablets", price: "19.99", threshold: 40, velocity: "high" },
  { name: "Anker PowerCore 10000mAh Power Bank", sku: "MOB-ANKER-PC10000", description: "Portable battery pack for field teams", price: "29.99", threshold: 25, velocity: "medium" },
  { name: "Apple USB-C to Lightning Cable 1m", sku: "CBL-APL-USBC-LTG1M", description: "Charging cable for company iPhones", price: "19.00", threshold: 45, velocity: "high" },
  { name: "Anker USB-C to USB-C Cable 6ft", sku: "CBL-ANKER-C2C6", description: "Durable 100W USB-C cable", price: "14.99", threshold: 60, velocity: "high" },
  { name: "Belkin HDMI 2.1 Cable 2m", sku: "CBL-BELKIN-HDMI2M", description: "High-speed HDMI cable for displays and meeting rooms", price: "24.99", threshold: 35, velocity: "high" },
  { name: "Cable Matters DisplayPort 1.4 Cable", sku: "CBL-CM-DP14", description: "DisplayPort cable for monitor deployments", price: "13.99", threshold: 30, velocity: "medium" },
  { name: "Cable Matters USB-C to HDMI Adapter", sku: "ADP-CM-USBC-HDMI", description: "USB-C HDMI adapter for conference rooms", price: "21.99", threshold: 26, velocity: "high" },
  { name: "StarTech USB-C to Ethernet Adapter", sku: "ADP-ST-USBC-ETH", description: "Gigabit Ethernet adapter for laptops", price: "29.99", threshold: 22, velocity: "medium" },
  { name: "StarTech DisplayPort to HDMI Adapter", sku: "ADP-ST-DP-HDMI", description: "Display adapter for mixed monitor setups", price: "18.99", threshold: 20, velocity: "medium" },
  { name: "Dell Dual Monitor Arm MDA20", sku: "OFF-DELL-MDA20", description: "Dual monitor arm for ergonomic desks", price: "169.00", threshold: 8, velocity: "medium" },
  { name: "Ergotron LX Desk Monitor Arm", sku: "OFF-ERG-LXARM", description: "Adjustable monitor arm for office workstations", price: "189.00", threshold: 6, velocity: "low" },
  { name: "Fellowes Powershred 79Ci Shredder", sku: "OFF-FEL-79CI", description: "Cross-cut office shredder", price: "249.00", threshold: 3, velocity: "low" },
  { name: "Brother HL-L2460DW Laser Printer", sku: "PRN-BRO-HLL2460DW", description: "Compact monochrome laser printer", price: "159.00", threshold: 5, velocity: "medium" },
  { name: "HP LaserJet Pro M404dn Printer", sku: "PRN-HP-M404DN", description: "Business monochrome laser printer", price: "229.00", threshold: 4, velocity: "medium" },
  { name: "Canon imageCLASS MF455dw", sku: "PRN-CAN-MF455DW", description: "Multifunction laser printer for departments", price: "349.00", threshold: 3, velocity: "low" },
  { name: "Brother TN830 Toner Cartridge", sku: "SUP-BRO-TN830", description: "Replacement toner for Brother laser printers", price: "54.99", threshold: 18, velocity: "high" },
  { name: "HP 58A Black Toner Cartridge", sku: "SUP-HP-58A", description: "Replacement toner for HP LaserJet printers", price: "99.99", threshold: 15, velocity: "medium" },
  { name: "Canon 057 Black Toner Cartridge", sku: "SUP-CAN-057", description: "Replacement toner for Canon imageCLASS printers", price: "109.99", threshold: 8, velocity: "low" },
  { name: "Fujitsu ScanSnap iX1600 Scanner", sku: "OFF-FUJ-IX1600", description: "Document scanner for admin teams", price: "419.00", threshold: 3, velocity: "low" },
  { name: "Epson WorkForce ES-580W Scanner", sku: "OFF-EPS-ES580W", description: "Wireless document scanner", price: "399.00", threshold: 3, velocity: "low" },
  { name: "Kensington VeriMark Fingerprint Key", sku: "SEC-KEN-VERIMARK", description: "USB fingerprint key for secure sign-in", price: "49.99", threshold: 10, velocity: "medium" },
  { name: "YubiKey 5C NFC Security Key", sku: "SEC-YUBI-5CNFC", description: "Hardware security key for MFA", price: "55.00", threshold: 18, velocity: "high" },
  { name: "YubiKey 5 NFC Security Key", sku: "SEC-YUBI-5NFC", description: "USB-A hardware security key for MFA", price: "50.00", threshold: 18, velocity: "high" },
  { name: "Kensington ClickSafe Laptop Lock", sku: "SEC-KEN-CLICKSAFE", description: "Cable lock for office laptops", price: "34.99", threshold: 20, velocity: "medium" },
  { name: "Targus 15.6 inch Classic Laptop Backpack", sku: "BAG-TAR-156CLASSIC", description: "Laptop backpack for employee onboarding", price: "39.99", threshold: 16, velocity: "medium" },
  { name: "Dell EcoLoop Pro Backpack", sku: "BAG-DELL-ECOLOOP", description: "Business laptop backpack", price: "74.99", threshold: 10, velocity: "medium" },
  { name: "Lenovo ThinkPad Essential Topload Case", sku: "BAG-LEN-TOPLOAD", description: "Laptop carrying case for ThinkPad users", price: "29.99", threshold: 12, velocity: "low" },
  { name: "Humanscale Foot Machine Footrest", sku: "OFF-HUM-FOOTREST", description: "Ergonomic footrest for office desks", price: "89.00", threshold: 5, velocity: "low" },
  { name: "Kensington SmartFit Laptop Riser", sku: "OFF-KEN-RISER", description: "Adjustable laptop stand for ergonomic workstations", price: "49.99", threshold: 14, velocity: "medium" },
  { name: "Rain Design mStand Laptop Stand", sku: "OFF-RAIN-MSTAND", description: "Aluminum laptop stand for desk setups", price: "59.99", threshold: 8, velocity: "low" },
  { name: "Elgato Key Light Air", sku: "AV-ELG-KEYLIGHTAIR", description: "Desktop lighting for video calls and training rooms", price: "129.99", threshold: 4, velocity: "low" },
  { name: "Logitech Rally Bar Mini", sku: "AV-LOGI-RALLYMINI", description: "Video bar for small meeting rooms", price: "2999.00", threshold: 2, velocity: "low" },
  { name: "Poly Studio X30 Video Bar", sku: "AV-POLY-X30", description: "All-in-one video bar for huddle rooms", price: "1699.00", threshold: 2, velocity: "low" },
  { name: "Neat Bar Video Meeting Device", sku: "AV-NEAT-BAR", description: "Meeting room video collaboration bar", price: "2499.00", threshold: 2, velocity: "low" },
  { name: "Shure MV5 USB Microphone", sku: "AUD-SHURE-MV5", description: "USB microphone for training and webinars", price: "99.00", threshold: 6, velocity: "low" },
  { name: "Blue Yeti USB Microphone", sku: "AUD-BLUE-YETI", description: "USB microphone for content and training teams", price: "129.99", threshold: 6, velocity: "low" },
  { name: "Samsung Galaxy Tab S9 FE", sku: "MOB-SAM-TABS9FE", description: "Android tablet for field operations", price: "449.00", threshold: 5, velocity: "medium" },
  { name: "Apple iPad 10th Gen Wi-Fi 64GB", sku: "MOB-APL-IPAD10-64", description: "Tablet for mobile teams and shared desks", price: "349.00", threshold: 6, velocity: "medium" },
  { name: "OtterBox Defender iPad Case", sku: "MOB-OTT-IPADDEF", description: "Rugged iPad case for field teams", price: "89.99", threshold: 10, velocity: "medium" },
  { name: "Zebra ZD421 Label Printer", sku: "OPS-ZEB-ZD421", description: "Thermal label printer for asset tagging", price: "449.00", threshold: 4, velocity: "low" },
  { name: "Zebra ZD421 Labels 2x1 Roll", sku: "OPS-ZEB-LBL2X1", description: "Thermal labels for asset and inventory tags", price: "18.99", threshold: 30, velocity: "high" },
  { name: "Dymo LabelWriter 550", sku: "OPS-DYMO-LW550", description: "Desktop label printer for admin desks", price: "109.00", threshold: 6, velocity: "medium" },
  { name: "Dymo LW Address Labels", sku: "OPS-DYMO-ADDRLBL", description: "Address labels for Dymo LabelWriter", price: "13.99", threshold: 25, velocity: "medium" },
  { name: "Eaton Tripp Lite 12-Outlet Surge Protector", sku: "PWR-EATON-SURG12", description: "Surge protector for office desks", price: "34.99", threshold: 28, velocity: "high" },
  { name: "Belkin 6-Outlet Surge Protector", sku: "PWR-BELKIN-SURG6", description: "Basic surge protector for workstations", price: "19.99", threshold: 35, velocity: "high" },
  { name: "Legrand Wiremold Cable Management Kit", sku: "OFF-LEG-CABLEKIT", description: "Cable raceway kit for office installations", price: "39.99", threshold: 12, velocity: "medium" },
  { name: "Velcro One-Wrap Cable Ties 100 Pack", sku: "OFF-VEL-CABLETIES", description: "Reusable cable ties for IT deployments", price: "12.99", threshold: 35, velocity: "high" },
  { name: "3M Privacy Filter 14 inch Laptop", sku: "SEC-3M-PF14", description: "Privacy filter for 14 inch business laptops", price: "39.99", threshold: 15, velocity: "medium" },
  { name: "3M Privacy Filter 24 inch Monitor", sku: "SEC-3M-PF24", description: "Privacy filter for 24 inch monitors", price: "89.99", threshold: 8, velocity: "low" },
  { name: "Kensington Pro Fit Ergo Vertical Mouse", sku: "PER-KEN-ERGO-MSE", description: "Vertical ergonomic mouse for office users", price: "44.99", threshold: 12, velocity: "medium" },
  { name: "Logitech Lift Vertical Mouse", sku: "PER-LOGI-LIFT", description: "Wireless vertical ergonomic mouse", price: "69.99", threshold: 12, velocity: "medium" },
  { name: "Dell Pro Wireless Keyboard and Mouse KM5221W", sku: "PER-DELL-KM5221W", description: "Wireless keyboard and mouse bundle", price: "49.99", threshold: 25, velocity: "high" },
  { name: "Microsoft Wireless Desktop 900", sku: "PER-MS-DESK900", description: "Wireless keyboard and mouse desktop set", price: "39.99", threshold: 18, velocity: "medium" },
  { name: "Logitech MK850 Performance Combo", sku: "PER-LOGI-MK850", description: "Wireless keyboard and mouse combo", price: "89.99", threshold: 12, velocity: "medium" },
  { name: "Plantronics Blackwire 5220 Headset", sku: "AUD-PLT-BW5220", description: "Wired USB headset for contact center users", price: "89.00", threshold: 20, velocity: "high" },
  { name: "Jabra Evolve 40 UC Headset", sku: "AUD-JAB-EVOLVE40", description: "Wired stereo headset for office calling", price: "74.00", threshold: 18, velocity: "medium" },
  { name: "Cisco Desk Camera 1080p", sku: "AV-CISCO-DESKCAM", description: "1080p webcam for Cisco meeting users", price: "119.00", threshold: 8, velocity: "low" },
  { name: "Alogic USB-C Dual Display Dock", sku: "DOCK-ALOGIC-DUAL", description: "Dual display USB-C dock for hot desks", price: "199.00", threshold: 7, velocity: "medium" },
  { name: "Kensington SD4780P USB-C Dock", sku: "DOCK-KEN-SD4780P", description: "USB-C dock with 100W power delivery", price: "219.00", threshold: 7, velocity: "medium" },
  { name: "TP-Link Archer AX55 Router", sku: "NET-TPL-AX55", description: "Wi-Fi 6 router for small branch offices", price: "129.00", threshold: 5, velocity: "low" },
  { name: "Cisco Meraki Go GX50 Firewall", sku: "NET-MERAKI-GX50", description: "Small business firewall gateway", price: "349.00", threshold: 3, velocity: "low" },
  { name: "Crucial MX500 SSD 1TB", sku: "STO-CRU-MX500-1TB", description: "Internal SATA SSD for workstation upgrades", price: "79.99", threshold: 12, velocity: "medium" },
  { name: "Samsung 870 EVO SSD 1TB", sku: "STO-SAM-870EVO-1TB", description: "Internal SATA SSD for desktop upgrades", price: "89.99", threshold: 10, velocity: "medium" },
  { name: "Crucial DDR4 16GB SODIMM", sku: "MEM-CRU-DDR4-16S", description: "Laptop memory module for upgrades", price: "39.99", threshold: 14, velocity: "medium" },
  { name: "Kingston DDR5 32GB SODIMM", sku: "MEM-KIN-DDR5-32S", description: "Laptop DDR5 memory module", price: "109.99", threshold: 8, velocity: "low" },
  { name: "Microsoft Surface Dock 2", sku: "DOCK-MS-SURFACE2", description: "Docking station for Surface devices", price: "259.00", threshold: 5, velocity: "low" },
  { name: "Microsoft Surface Arc Mouse", sku: "PER-MS-ARCMOUSE", description: "Portable wireless mouse for mobile users", price: "79.99", threshold: 10, velocity: "low" }
];

function daysAgo(days: number, hour = 10, minute = 0) {
  const date = new Date(now);
  date.setDate(date.getDate() - days);
  date.setHours(hour, minute, 0, 0);
  return date;
}

function pick<T>(items: T[], index: number) {
  return items[index % items.length];
}

function stockFor(index: number, threshold: number) {
  if (index < 12) return 0;
  if (index < 36) return 1 + (index % Math.max(threshold, 2));
  return threshold + 8 + ((index * 7) % 76);
}

function saleQuantity(product: ProductSeed, sequence: number) {
  const max = product.velocity === "high" ? 14 : product.velocity === "medium" ? 8 : 4;
  return 1 + ((sequence * 5 + product.sku.length) % max);
}

function saleDay(sequence: number) {
  if (sequence < 36) return 0;
  if (sequence < 70) return 1;
  if (sequence < 168) return 2 + (sequence % 6);
  return 8 + (sequence % 22);
}

function formatMoney(value: number) {
  return value.toFixed(2);
}

async function main() {
  await prisma.auditLog.deleteMany();
  await prisma.stockMovement.deleteMany();
  await prisma.sale.deleteMany();
  await prisma.product.deleteMany();

  const weightedProductIndexes = products.flatMap((product, index) => {
    const weight = product.velocity === "high" ? 6 : product.velocity === "medium" ? 3 : 1;
    return Array.from({ length: weight }, () => index);
  });
  const saleCount = 372;
  const salePlans: SalePlan[] = Array.from({ length: saleCount }, (_, index) => {
    const productIndex = pick(weightedProductIndexes, index * 17 + Math.floor(index / 5));
    const product = products[productIndex];
    return {
      productIndex,
      quantitySold: saleQuantity(product, index),
      createdAt: daysAgo(saleDay(index), 8 + (index % 10), (index * 7) % 60),
      notes: pick(saleNotes, index)
    };
  }).sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  const soldByProduct = new Map<number, number>();

  for (const sale of salePlans) {
    soldByProduct.set(sale.productIndex, (soldByProduct.get(sale.productIndex) || 0) + sale.quantitySold);
  }

  const createdProducts: CreatedProduct[] = [];

  for (const [index, product] of products.entries()) {
    const finalStock = stockFor(index, product.threshold);
    const plannedAdjustment = index % 5 === 0 ? 30 + (index % 21) : index % 9 === 0 ? -4 : 0;
    const soldUnits = soldByProduct.get(index) || 0;
    const adjustment =
      plannedAdjustment > 0
        ? Math.min(plannedAdjustment, Math.max(0, finalStock + soldUnits))
        : plannedAdjustment;
    const openingStock = Math.max(0, finalStock + soldUnits - adjustment);
    const createdAt = daysAgo(120 - (index % 75), 9 + (index % 7), index % 50);

    const created = await prisma.product.create({
      data: {
        name: product.name,
        sku: product.sku,
        description: product.description,
        price: product.price,
        stockQuantity: finalStock,
        lowStockThreshold: product.threshold,
        createdAt,
        updatedAt: daysAgo(index % 14, 10 + (index % 6), index % 55)
      }
    });

    createdProducts.push({ ...product, id: created.id, finalStock, openingStock, adjustment });

    await prisma.stockMovement.create({
      data: {
        productId: created.id,
        movementType: "STOCK_IN",
        quantityDelta: openingStock,
        unitPrice: product.price,
        notes: "Opening enterprise inventory load",
        createdAt
      }
    });

    await prisma.auditLog.create({
      data: {
        entityType: "product",
        entityId: created.id,
        action: "PRODUCT_CREATED",
        actor: pick(actors, index),
        changes: JSON.stringify({
          name: product.name,
          sku: product.sku,
          price: product.price,
          stockQuantity: openingStock,
          lowStockThreshold: product.threshold
        }),
        createdAt
      }
    });

    if (adjustment !== 0) {
      const reason = pick(stockReasons, index);
      const adjustedAt = daysAgo(26 - (index % 21), 13, index % 45);
      await prisma.stockMovement.create({
        data: {
          productId: created.id,
          movementType: "ADJUSTMENT",
          quantityDelta: adjustment,
          unitPrice: product.price,
          notes: reason,
          createdAt: adjustedAt
        }
      });
      await prisma.auditLog.create({
        data: {
          entityType: "product",
          entityId: created.id,
          action: "STOCK_ADJUSTED",
          actor: pick(actors, index + 1),
          changes: JSON.stringify({
            productName: product.name,
            sku: product.sku,
            delta: adjustment,
            reason,
            stockQuantity: Math.max(finalStock, openingStock + adjustment)
          }),
          createdAt: adjustedAt
        }
      });
    }

    if (index % 17 === 0) {
      await prisma.auditLog.create({
        data: {
          entityType: "product",
          entityId: created.id,
          action: "PRODUCT_UPDATED",
          actor: "inventory-manager",
          changes: JSON.stringify({
            name: product.name,
            lowStockThreshold: product.threshold,
            note: "Revised reorder threshold after monthly demand review"
          }),
          createdAt: daysAgo(18 - (index % 12), 15, index % 40)
        }
      });
    }
  }

  const runningStock = new Map(createdProducts.map((product) => [product.id, product.openingStock + product.adjustment]));

  for (const [index, salePlan] of salePlans.entries()) {
    const product = createdProducts[salePlan.productIndex];
    const quantitySold = salePlan.quantitySold;
    const unitPrice = Number(product.price);
    const totalAmount = unitPrice * quantitySold;
    const remainingStock = Math.max(0, (runningStock.get(product.id) || product.openingStock) - quantitySold);
    runningStock.set(product.id, remainingStock);

    const sale = await prisma.sale.create({
      data: {
        productId: product.id,
        quantitySold,
        unitPrice: product.price,
        totalAmount: formatMoney(totalAmount),
        notes: salePlan.notes,
        createdAt: salePlan.createdAt
      }
    });

    await prisma.stockMovement.create({
      data: {
        productId: product.id,
        movementType: "SALE",
        quantityDelta: -quantitySold,
        referenceId: sale.id,
        unitPrice: product.price,
        notes: salePlan.notes,
        createdAt: salePlan.createdAt
      }
    });

    await prisma.auditLog.create({
      data: {
        entityType: "sale",
        entityId: sale.id,
        action: "SALE_RECORDED",
        actor: pick(actors, index + 2),
        changes: JSON.stringify({
          productId: product.id,
          productName: product.name,
          sku: product.sku,
          quantitySold,
          unitPrice: product.price,
          totalAmount: formatMoney(totalAmount),
          remainingStock
        }),
        createdAt: salePlan.createdAt
      }
    });
  }

  await prisma.auditLog.create({
    data: {
      entityType: "product",
      entityId: 0,
      action: "CSV_IMPORT",
      actor: "operations-lead",
      changes: JSON.stringify({ imported: products.length, failed: 0 }),
      createdAt: daysAgo(31, 11, 20)
    }
  });

  console.log(`Seeded ${products.length} products, ${saleCount} sales, stock movements, and audit history.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
