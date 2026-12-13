// Bundled by esbuild at build time. Exposes Capacitor plugins as globals for the plain-script app.
import { BleClient } from '@capacitor-community/bluetooth-le';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
window.BleClient = BleClient;
window.CapFilesystem = Filesystem;
window.CapDirectory = Directory;
window.CapShare = Share;
