<?php
// Acte — server: conturi prin link de invitație, date per utilizator, curs BNR.
declare(strict_types=1);
if (!function_exists('str_contains')) { function str_contains($h, $n) { return $n === '' || strpos($h, $n) !== false; } }
if (!function_exists('str_starts_with')) { function str_starts_with($h, $n) { return strncmp($h, $n, strlen($n)) === 0; } }
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

$CFG = is_file(__DIR__ . '/config.php') ? require __DIR__ . '/config.php' : [];
const COOKIE = 'acte_s';
const SESSION_DAYS = 400;
const INVITE_DAYS = 7;
const UPDATE_BASE = 'https://github.com/SergiuGabriel/rbktoujmo1j/releases/download/web/';

function out($data, int $code = 200) { http_response_code($code); echo json_encode($data, JSON_UNESCAPED_UNICODE); exit; }
function fail(string $msg, int $code = 400) { out(['error' => $msg], $code); }

// baza de date stă în afara folderului public, dacă se poate
function dataDir(): string {
  $outside = dirname(__DIR__, 2) . '/acte-data';
  if ((is_dir($outside) || @mkdir($outside, 0700, true)) && is_writable($outside)) return $outside;
  $inside = __DIR__ . '/data';
  if (!is_dir($inside)) { @mkdir($inside, 0700, true); }
  @file_put_contents($inside . '/.htaccess', "Require all denied\nDeny from all\n");
  return $inside;
}
function db(): PDO {
  static $db = null; if ($db) return $db;
  $db = new PDO('sqlite:' . dataDir() . '/acte.sqlite', null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
  $db->exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;');
  $db->exec('CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, name TEXT NOT NULL, admin INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, active INTEGER NOT NULL DEFAULT 1);
    CREATE TABLE IF NOT EXISTS invites(hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL, created INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, device TEXT, created INTEGER NOT NULL, seen INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS settings(user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, json TEXT NOT NULL, upd INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS clients(user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, id TEXT NOT NULL, json TEXT NOT NULL, upd INTEGER NOT NULL, PRIMARY KEY(user_id,id));
    CREATE TABLE IF NOT EXISTS cache(k TEXT PRIMARY KEY, v TEXT NOT NULL, t INTEGER NOT NULL);');
  return $db;
}
$h = fn(string $t): string => hash('sha256', $t);
$tok = fn(): string => rtrim(strtr(base64_encode(random_bytes(24)), '+/', '-_'), '=');

function setSessCookie(string $v, int $days): void {
  setcookie(COOKIE, $v, ['expires' => $days ? time() + $days * 86400 : time() - 3600, 'path' => dirname($_SERVER['SCRIPT_NAME']) . '/', 'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off', 'httponly' => true, 'samesite' => 'Lax']);
}
function me(): ?array {
  global $h; $c = $_COOKIE[COOKIE] ?? ''; if (strlen($c) < 20) return null;
  $s = db()->prepare('SELECT u.id,u.name,u.admin,s.hash FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.hash=? AND u.active=1');
  $s->execute([$h($c)]); $u = $s->fetch(); if (!$u) return null;
  db()->prepare('UPDATE sessions SET seen=? WHERE hash=?')->execute([time(), $u['hash']]);
  return $u;
}
function need(bool $admin = false): array { $u = me(); if (!$u) fail('Nu ești conectat.', 401); if ($admin && !$u['admin']) fail('Doar administratorul poate face asta.', 403); return $u; }
function body(): array { $b = json_decode(file_get_contents('php://input') ?: 'null', true); return is_array($b) ? $b : []; }
function inviteLink(int $uid): string {
  global $h, $tok; $t = $tok();
  db()->prepare('INSERT INTO invites(hash,user_id,expires,created) VALUES(?,?,?,?)')->execute([$h($t), $uid, time() + INVITE_DAYS * 86400, time()]);
  $scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
  return $scheme . '://' . $_SERVER['HTTP_HOST'] . rtrim(dirname($_SERVER['SCRIPT_NAME']), '/') . '/?invite=' . $t;
}
function device(): string { $ua = $_SERVER['HTTP_USER_AGENT'] ?? ''; foreach (['iPhone', 'iPad', 'Android', 'Acte/', 'Macintosh', 'Windows'] as $k) if (str_contains($ua, $k)) return ['Acte/' => 'Aplicația de Mac', 'Macintosh' => 'Mac'][$k] ?? $k; return 'Dispozitiv'; }


// ---------- actualizare automată a site-ului (fără FTP, fără parole) ----------
function httpGet(string $url, int $timeout = 30): ?string {
  if (function_exists('curl_init')) {
    $c = curl_init($url); curl_setopt_array($c, [CURLOPT_RETURNTRANSFER => true, CURLOPT_FOLLOWLOCATION => true, CURLOPT_TIMEOUT => $timeout, CURLOPT_USERAGENT => 'Acte']);
    $r = curl_exec($c); $code = curl_getinfo($c, CURLINFO_HTTP_CODE); curl_close($c); return ($r !== false && $code === 200) ? $r : null;
  }
  $r = @file_get_contents($url, false, stream_context_create(['http' => ['timeout' => $timeout, 'user_agent' => 'Acte', 'follow_location' => 1]])); return $r === false ? null : $r;
}
function localVersion(): string { $v = @json_decode((string)@file_get_contents(__DIR__ . '/version.json'), true); return (string)($v['version'] ?? '0'); }
function selfUpdate(bool $force = false): array {
  $now = time(); $c = db()->query("SELECT t FROM cache WHERE k='upd'")->fetchColumn();
  if (!$force && $c && $now - (int)$c < 1800) return ['checked' => false];
  db()->prepare("INSERT INTO cache(k,v,t) VALUES('upd','',?) ON CONFLICT(k) DO UPDATE SET t=excluded.t")->execute([$now]);
  $rv = json_decode((string)httpGet(UPDATE_BASE . 'version.json', 15), true); $new = (string)($rv['version'] ?? '');
  $cur = localVersion();
  if ($new === '' || version_compare($new, $cur, '<=')) return ['checked' => true, 'version' => $cur];
  if (!class_exists('ZipArchive')) return ['checked' => true, 'error' => 'zip'];
  $zipData = httpGet(UPDATE_BASE . 'web.zip', 120);
  if (!$zipData || (isset($rv['sha256']) && !hash_equals((string)$rv['sha256'], hash('sha256', $zipData)))) return ['checked' => true, 'error' => 'download'];
  $tmp = dataDir() . '/upd-' . bin2hex(random_bytes(4)); @mkdir($tmp, 0700);
  file_put_contents("$tmp/w.zip", $zipData);
  $z = new ZipArchive(); if ($z->open("$tmp/w.zip") !== true) return ['checked' => true, 'error' => 'zip'];
  $z->extractTo("$tmp/x"); $z->close();
  $src = "$tmp/x"; if (!is_file("$src/index.html") || !is_file("$src/api.php")) return ['checked' => true, 'error' => 'arhiva'];
  // copiază fișierele noi peste cele vechi; config.php și datele nu se ating
  $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($src, FilesystemIterator::SKIP_DOTS), RecursiveIteratorIterator::SELF_FIRST);
  $files = [];
  foreach ($it as $f) { $rel = substr($f->getPathname(), strlen($src) + 1);
    if ($rel === 'config.php' || str_starts_with($rel, 'data/') || str_contains($rel, '..')) continue;
    if ($f->isDir()) { @mkdir(__DIR__ . '/' . $rel, 0755, true); continue; }
    $files[] = $rel; }
  usort($files, fn($a, $b) => ($a === 'api.php') <=> ($b === 'api.php')); // api.php ultimul
  foreach ($files as $rel) { $d = __DIR__ . '/' . $rel; @copy("$src/$rel", "$d.new"); @rename("$d.new", $d); }
  $rm = function ($p) use (&$rm) { if (is_dir($p)) { foreach (scandir($p) as $x) if ($x !== '.' && $x !== '..') $rm("$p/$x"); @rmdir($p); } else @unlink($p); }; $rm($tmp);
  if (function_exists('opcache_reset')) @opcache_reset();
  return ['checked' => true, 'updated' => $new];
}

// ---------- legătură pentru adminul site-ului principal (server la server) ----------
// Cheia se generează singură pe server, în folderul de date (în afara site-ului). Adminul site-ului o citește de acolo.
function extKey(): string {
  $f = dataDir() . '/ext.key';
  if (!is_file($f)) { file_put_contents($f, bin2hex(random_bytes(32))); @chmod($f, 0600); }
  return trim((string)file_get_contents($f));
}
function extAuth(): bool {
  $key = extKey();
  $k = $_SERVER['HTTP_X_ACTE_KEY'] ?? '';
  if ($k === '' && preg_match('/^Bearer\s+(\S+)$/', $_SERVER['HTTP_AUTHORIZATION'] ?? ($_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? ''), $m)) $k = $m[1];
  return $k !== '' && hash_equals($key, $k);
}

$a = $_GET['a'] ?? '';
$post = $_SERVER['REQUEST_METHOD'] === 'POST';
$ext = str_starts_with($a, 'ext_');
if ($ext && !extAuth()) fail('Cheie greșită.', 403);
// orice modificare cere antetul propriu: un formular de pe alt site nu-l poate trimite
if ($post && !$ext && ($_SERVER['HTTP_X_ACTE'] ?? '') !== '1') fail('Cerere respinsă.', 403);

try {
  switch ($a) {
    case 'health': out(['ok' => true, 'php' => PHP_VERSION, 'version' => localVersion(), 'zip' => class_exists('ZipArchive'), 'curl' => function_exists('curl_init'), 'users' => (int)db()->query('SELECT COUNT(*) FROM users')->fetchColumn()]);
    case 'update': { $u = me(); $force = $post && $u && !empty(body()['force']) && $u['admin']; out(selfUpdate($force)); }

    // primul cont (administratorul): doar cu cheia din config.php, și doar cât timp nu există niciun cont
    case 'setup': {
      if (!$post) fail('POST', 405);
      $key = (string)(body()['key'] ?? '');
      if (empty($CFG['setup_key']) || strlen($CFG['setup_key']) < 12 || !hash_equals($CFG['setup_key'], $key)) fail('Cheie greșită.', 403);
      if ((int)db()->query('SELECT COUNT(*) FROM users')->fetchColumn() > 0) fail('Administratorul există deja.', 409);
      db()->prepare('INSERT INTO users(name,admin,created) VALUES(?,1,?)')->execute([trim((string)(body()['name'] ?? '')) ?: 'Administrator', time()]);
      $uid = (int)db()->lastInsertId(); $t = $tok();
      db()->prepare('INSERT INTO sessions(hash,user_id,device,created,seen) VALUES(?,?,?,?,?)')->execute([$h($t), $uid, device(), time(), time()]);
      setSessCookie($t, SESSION_DAYS); out(['ok' => true]);
    }

    case 'join': {
      if (!$post) fail('POST', 405);
      $t = (string)(body()['invite'] ?? '');
      $s = db()->prepare('SELECT i.user_id FROM invites i JOIN users u ON u.id=i.user_id WHERE i.hash=? AND i.expires>? AND u.active=1');
      $s->execute([$h($t), time()]); $uid = $s->fetchColumn();
      if (!$uid) fail('Linkul de invitație nu mai e valabil. Cere unul nou.', 403);
      $st = $tok();
      db()->prepare('INSERT INTO sessions(hash,user_id,device,created,seen) VALUES(?,?,?,?,?)')->execute([$h($st), $uid, device(), time(), time()]);
      setSessCookie($st, SESSION_DAYS); out(['ok' => true]);
    }

    case 'me': { $u = me(); out($u ? ['id' => (int)$u['id'], 'name' => $u['name'], 'admin' => (bool)$u['admin']] : ['id' => null, 'setup' => (int)db()->query('SELECT COUNT(*) FROM users')->fetchColumn() === 0]); }

    case 'logout': { if (!$post) fail('POST', 405); $u = me(); if ($u) db()->prepare('DELETE FROM sessions WHERE hash=?')->execute([$u['hash']]); setSessCookie('', 0); out(['ok' => true]); }

    case 'settings': {
      $u = need();
      if ($post) { $j = file_get_contents('php://input') ?: '{}'; if (strlen($j) > 8_000_000 || !is_array(json_decode($j, true))) fail('Date invalide.');
        db()->prepare('INSERT INTO settings(user_id,json,upd) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET json=excluded.json,upd=excluded.upd')->execute([$u['id'], $j, time()]); out(['ok' => true]); }
      $s = db()->prepare('SELECT json FROM settings WHERE user_id=?'); $s->execute([$u['id']]); $j = $s->fetchColumn();
      echo $j ?: 'null'; exit;
    }

    case 'clients': {
      $u = need(); $s = db()->prepare('SELECT json FROM clients WHERE user_id=? ORDER BY upd DESC'); $s->execute([$u['id']]);
      echo '[' . implode(',', array_column($s->fetchAll(), 'json')) . ']'; exit;
    }
    case 'client': {
      $u = need(); if (!$post) fail('POST', 405); $b = body(); $id = (string)($b['id'] ?? '');
      if (!preg_match('/^[a-z0-9]{4,40}$/i', $id)) fail('Id invalid.');
      if (!empty($b['_delete'])) { db()->prepare('DELETE FROM clients WHERE user_id=? AND id=?')->execute([$u['id'], $id]); out(['ok' => true]); }
      $j = json_encode($b, JSON_UNESCAPED_UNICODE); if (strlen($j) > 4_000_000) fail('Prea mare.');
      db()->prepare('INSERT INTO clients(user_id,id,json,upd) VALUES(?,?,?,?) ON CONFLICT(user_id,id) DO UPDATE SET json=excluded.json,upd=excluded.upd')->execute([$u['id'], $id, $j, time()]);
      out(['ok' => true]);
    }

    case 'bnr': {
      need(); $c = db()->query("SELECT v,t FROM cache WHERE k='bnr'")->fetch();
      if ($c && time() - (int)$c['t'] < 3600) { echo $c['v']; exit; }
      $x = httpGet('https://www.bnr.ro/nbrfxrates.xml', 10);
      if ($x && preg_match('/<Cube date="(\d{4}-\d{2}-\d{2})"[\s\S]*?<Rate currency="EUR">([\d.]+)<\/Rate>/', $x, $m)) {
        $v = json_encode(['date' => $m[1], 'eur' => (float)$m[2]]);
        db()->prepare("INSERT INTO cache(k,v,t) VALUES('bnr',?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v,t=excluded.t")->execute([$v, time()]);
        echo $v; exit;
      }
      if ($c) { echo $c['v']; exit; }
      fail('BNR indisponibil', 502);
    }

    case 'anaf': {
      need(); if (!$post) fail('POST', 405);
      $cui = preg_replace('/\D/', '', (string)(body()['cui'] ?? ''));
      if ($cui === '' || strlen($cui) > 10) fail('CIF invalid.');
      $ck = 'anaf' . $cui; $c = db()->prepare('SELECT v,t FROM cache WHERE k=?'); $c->execute([$ck]); $c = $c->fetch();
      if ($c && time() - (int)$c['t'] < 86400) { echo $c['v']; exit; }
      // ANAF permite o cerere pe secundă
      $l = db()->query("SELECT t FROM cache WHERE k='anafT'")->fetchColumn(); if ($l && time() - (int)$l < 2) sleep(1);
      db()->prepare("INSERT INTO cache(k,v,t) VALUES('anafT','',?) ON CONFLICT(k) DO UPDATE SET t=excluded.t")->execute([time()]);
      $body = json_encode([['cui' => (int)$cui, 'data' => date('Y-m-d')]]); $r = null;
      if (function_exists('curl_init')) {
        $h = curl_init('https://webservicesp.anaf.ro/api/PlatitorTvaRest/v9/tva');
        curl_setopt_array($h, [CURLOPT_POST => true, CURLOPT_POSTFIELDS => $body, CURLOPT_HTTPHEADER => ['Content-Type: application/json'], CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 15, CURLOPT_USERAGENT => 'Acte']);
        $r = curl_exec($h); $code = curl_getinfo($h, CURLINFO_HTTP_CODE); curl_close($h); if ($code !== 200) $r = null;
      }
      $j = $r ? json_decode($r, true) : null; $f = $j['found'][0] ?? null;
      if (!$f) { if (is_array($j)) fail('ANAF nu are date pentru acest CIF.', 404); fail('ANAF nu răspunde acum. Încearcă din nou.', 502); }
      $g = $f['date_generale'] ?? []; $a = $f['adresa_sediu_social'] ?? [];
      $tva = !empty($f['inregistrare_scop_Tva']['scpTVA']);
      $adr = trim((string)($g['adresa'] ?? ''));
      $out = json_encode(['cui' => $cui, 'tva' => $tva, 'cif' => ($tva ? 'RO' : '') . $cui, 'den' => trim((string)($g['denumire'] ?? '')),
        'reg' => trim((string)($g['nrRegCom'] ?? '')), 'adresa' => $adr, 'judet' => trim((string)($a['sdenumire_Judet'] ?? '')),
        'cod' => trim((string)($a['scod_Postal'] ?? ($g['codPostal'] ?? ''))), 'tel' => trim((string)($g['telefon'] ?? '')),
        'iban' => trim((string)($g['iban'] ?? '')), 'stare' => trim((string)($g['stare_inregistrare'] ?? ''))], JSON_UNESCAPED_UNICODE);
      db()->prepare("INSERT INTO cache(k,v,t) VALUES(?,?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v,t=excluded.t")->execute([$ck, $out, time()]);
      echo $out; exit;
    }

    // ---------- pentru adminul site-ului (cu cheia ext) ----------
    case 'ext_users': {
      $r = db()->query('SELECT u.id,u.name,u.admin,u.active,u.created,(SELECT COUNT(*) FROM sessions s WHERE s.user_id=u.id) devices,(SELECT MAX(seen) FROM sessions s WHERE s.user_id=u.id) seen FROM users u ORDER BY u.created')->fetchAll();
      out(array_map(fn($x) => ['id' => (int)$x['id'], 'name' => $x['name'], 'admin' => (bool)$x['admin'], 'active' => (bool)$x['active'], 'devices' => (int)$x['devices'], 'last_seen' => (int)$x['seen'], 'created' => (int)$x['created']], $r));
    }
    case 'ext_add': {
      if (!$post) fail('POST', 405); $n = trim((string)(body()['name'] ?? '')); if ($n === '') fail('Lipsește name.');
      db()->prepare('INSERT INTO users(name,admin,created) VALUES(?,0,?)')->execute([mb_substr($n, 0, 80), time()]);
      $id = (int)db()->lastInsertId(); out(['id' => $id, 'link' => inviteLink($id)]);
    }
    case 'ext_invite': {
      if (!$post) fail('POST', 405); $uid = (int)(body()['user'] ?? 0);
      $s = db()->prepare('SELECT active FROM users WHERE id=?'); $s->execute([$uid]); $act = $s->fetchColumn();
      if ($act === false) fail('Utilizator inexistent.', 404); if (!$act) fail('Accesul e scos. Folosește ext_revoke cu restore=1.', 409);
      out(['link' => inviteLink($uid)]);
    }
    case 'ext_revoke': {
      if (!$post) fail('POST', 405); $uid = (int)(body()['user'] ?? 0); $restore = !empty(body()['restore']);
      $s = db()->prepare('SELECT admin FROM users WHERE id=?'); $s->execute([$uid]); $adm = $s->fetchColumn();
      if ($adm === false) fail('Utilizator inexistent.', 404); if ($adm && !$restore) fail('Administratorul nu poate fi scos.', 409);
      if (!$restore) { db()->prepare('DELETE FROM sessions WHERE user_id=?')->execute([$uid]); db()->prepare('DELETE FROM invites WHERE user_id=?')->execute([$uid]); }
      db()->prepare('UPDATE users SET active=? WHERE id=?')->execute([$restore ? 1 : 0, $uid]); out(['ok' => true]);
    }

    // ---------- administrare (doar tu) ----------
    case 'users': {
      $me = need(true);
      $r = db()->query('SELECT u.id,u.name,u.admin,u.active,u.created,(SELECT COUNT(*) FROM sessions s WHERE s.user_id=u.id) devices,(SELECT MAX(seen) FROM sessions s WHERE s.user_id=u.id) seen FROM users u ORDER BY u.admin DESC,u.created')->fetchAll();
      out(array_map(fn($x) => ['id' => (int)$x['id'], 'name' => $x['name'], 'admin' => (bool)$x['admin'], 'active' => (bool)$x['active'], 'devices' => (int)$x['devices'], 'seen' => (int)$x['seen'], 'me' => (int)$x['id'] === (int)$me['id']], $r));
    }
    case 'user_add': {
      need(true); if (!$post) fail('POST', 405); $n = trim((string)(body()['name'] ?? '')); if ($n === '') fail('Scrie un nume.');
      db()->prepare('INSERT INTO users(name,admin,created) VALUES(?,0,?)')->execute([mb_substr($n, 0, 80), time()]);
      out(['link' => inviteLink((int)db()->lastInsertId())]);
    }
    case 'invite': {
      $me = need(); if (!$post) fail('POST', 405); $uid = (int)(body()['user'] ?? $me['id']);
      if ($uid !== (int)$me['id'] && !$me['admin']) fail('Doar administratorul poate face asta.', 403);
      out(['link' => inviteLink($uid)]);
    }
    case 'user_revoke': {
      $me = need(true); if (!$post) fail('POST', 405); $uid = (int)(body()['user'] ?? 0);
      if ($uid === (int)$me['id']) fail('Nu-ți poți scoate propriul acces.');
      db()->prepare('DELETE FROM sessions WHERE user_id=?')->execute([$uid]);
      db()->prepare('DELETE FROM invites WHERE user_id=?')->execute([$uid]);
      db()->prepare('UPDATE users SET active=? WHERE id=?')->execute([empty(body()['restore']) ? 0 : 1, $uid]);
      out(['ok' => true]);
    }
    case 'devices_out': { $me = need(); if (!$post) fail('POST', 405);
      db()->prepare('DELETE FROM sessions WHERE user_id=? AND hash<>?')->execute([$me['id'], $me['hash']]); out(['ok' => true]); }

    default: fail('Necunoscut', 404);
  }
} catch (Throwable $e) {
  error_log('Acte: ' . $e->getMessage());
  fail('Eroare pe server. Încearcă din nou.', 500);
}
