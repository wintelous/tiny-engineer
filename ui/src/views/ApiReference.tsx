// Keep the routes and parameter values in sync with docs/api/openapi.yaml.
const ROUTES = [
  ["GET", "/", "Web control panel"],
  ["GET", "/animations", "Animations page"],
  ["GET", "/tests", "Hardware tests page"],
  ["GET", "/servo", "Servo control page"],
  ["GET", "/extensions", "Extensions page"],
  ["GET", "/actions", "Actions page"],
  ["GET", "/config", "Config page"],
  ["GET", "/api", "This API reference"],
  ["GET", "/auth", "Whether API auth is required (always public)"],
  ["GET", "/health", "Health JSON, no side effects"],
  ["GET", "/settings", "Persistent settings"],
  ["POST", "/settings", "Update settings (see parameters below)"],
  ["POST", "/settings/reset", "Reset settings and keep calibration and face pose"],
  ["PUT", "/settings/wifi", "Replace the saved WiFi networks (JSON body)"],
  ["GET", "/settings/actions", "List on-device Actions"],
  ["PUT", "/settings/actions", "Replace on-device Actions (JSON body)"],
  ["POST", "/actions/test", "Simulate an event type for Actions"],
  ["GET", "/extensions/lcd1602/text", "Read both LCD lines"],
  ["POST", "/extensions/lcd1602/text", "Update the LCD text"],
  ["DELETE", "/extensions/lcd1602/text", "Clear the LCD text"],
  ["GET", "/extensions/lcd1602/brightness", "Read backlight brightness"],
  ["POST", "/extensions/lcd1602/brightness", "Set backlight brightness"],
  ["GET", "/extensions/lcd1602/color", "Read the RGB backlight color"],
  ["POST", "/extensions/lcd1602/color", "Set the RGB backlight color"],
  ["GET", "/anim", "Current animation name"],
  ["POST", "/anim", "Set animation (see parameters below)"],
  ["POST", "/play", "Stream a WAV while an animation runs (see parameters below)"],
  ["POST", "/play/{name}", "Stream a WAV with a named animation"],
  ["POST", "/test/audio", "Play tone test"],
  ["POST", "/test/audio/bell", "Play bell WAV from LittleFS"],
  ["POST", "/test/screen", "OLED demo"],
  ["POST", "/test/movement", "All servos exercise"],
  ["POST", "/test/led", "RGB LED cycle"],
  ["POST", "/test/servo", "Move one servo (see parameters below)"],
  [
    "POST",
    "/servo/calibrate",
    "Calibrate one joint: slow 0–180° move, pauses animations (see parameters below)",
  ],
  ["PUT", "/settings/servo", "Save one joint's safe range (see parameters below)"],
  ["POST", "/setup/servo", "Setup AP only: slow 0–180° move (see parameters below)"],
  [
    "POST",
    "/setup/led",
    "Setup AP only: light logical RGB or one WS2812 wire byte (see parameters below)",
  ],
  ["POST", "/setup/audio", "Setup AP only: play welcome.wav from LittleFS"],
  ["POST", "/setup/oled", "Setup AP only: preview OLED 180° rotation (see parameters below)"],
  ["POST", "/servos/park", "Center all servos at mid and hold PWM until reboot"],
] as const;

export function ApiReference() {
  return (
    <section>
      <h2 className="page-title">API reference</h2>
      <p className="page-desc">
        JSON HTTP API on port 80. Optional Bearer auth when an access token is configured. Test
        routes are POST only. <code>GET /auth</code> is always public. Fields go in a JSON body with{" "}
        <code>Content-Type: application/json</code>, except <code>POST /anim</code> (query{" "}
        <code>name</code>) and <code>POST /play</code> (WAV body).
      </p>
      <table>
        <thead>
          <tr>
            <th>Method</th>
            <th>Path</th>
            <th>Description</th>
          </tr>
        </thead>
        <tbody>
          {ROUTES.map(([method, path, description]) => (
            <tr key={`${method} ${path}`}>
              <td>{method}</td>
              <td>
                <code>{path}</code>
              </td>
              <td>{description}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        POST <code>/settings</code> &mdash; JSON body fields (at least one required):
      </p>
      <table>
        <thead>
          <tr>
            <th>Field</th>
            <th>Type</th>
            <th>Range</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <code>sleep_timeout</code>
            </td>
            <td>integer</td>
            <td>1&ndash;1440 minutes (positive)</td>
          </tr>
          <tr>
            <td>
              <code>hostname</code>
            </td>
            <td>string</td>
            <td>
              1&ndash;31 chars, <code>[A-Za-z0-9-]</code>, not starting/ending with <code>-</code>
            </td>
          </tr>
          <tr>
            <td>
              <code>volume</code>
            </td>
            <td>integer</td>
            <td>0&ndash;100 percent (default 70, SuperMini 100)</td>
          </tr>
          <tr>
            <td>
              <code>welcome</code>
            </td>
            <td>boolean</td>
            <td>Boot welcome animation</td>
          </tr>
          <tr>
            <td>
              <code>serial_log</code>
            </td>
            <td>boolean</td>
            <td>USB serial debug logging</td>
          </tr>
          <tr>
            <td>
              <code>push_button</code>
            </td>
            <td>boolean</td>
            <td>Extension-port push-button (default false; immediate)</td>
          </tr>
          <tr>
            <td>
              <code>push_button_pin</code>
            </td>
            <td>integer</td>
            <td>
              Extension-port GPIO 6, 7, 20, or 21, or 9 (BOOT button) (default 20; persists when
              off; immediate); SuperMini build: 9, 20, or 21
            </td>
          </tr>
          <tr>
            <td>
              <code>mic</code>
            </td>
            <td>boolean</td>
            <td>Enable the push-to-talk microphone (default false)</td>
          </tr>
          <tr>
            <td>
              <code>mic_data_pin</code>
            </td>
            <td>integer</td>
            <td>GPIO 6, 7, 20, or 21 (default 6). SuperMini uses 20 or 21 (default 20).</td>
          </tr>
          <tr>
            <td>
              <code>mic_ptt_pin</code>
            </td>
            <td>integer</td>
            <td>
              GPIO 6, 7, 20, or 21 (default 7). SuperMini uses 20 or 21 (default 21). Use a
              different pin from the data pin.
            </td>
          </tr>
          <tr>
            <td>
              <code>lcd1602</code>
            </td>
            <td>boolean</td>
            <td>Enable the LCD 1602 extension (default false)</td>
          </tr>
          <tr>
            <td>
              <code>lcd1602_backlight_sleep</code>
            </td>
            <td>boolean</td>
            <td>Dim the backlight during sleep (default true)</td>
          </tr>
          <tr>
            <td>
              <code>lcd1602_welcome_hello</code>
            </td>
            <td>boolean</td>
            <td>Show HELLO / HUMAN during welcome (default false)</td>
          </tr>
          <tr>
            <td>
              <code>lcd1602_boot</code>
            </td>
            <td>string</td>
            <td>
              <code>none</code>, <code>last</code>, or <code>config</code>
            </td>
          </tr>
          <tr>
            <td>
              <code>lcd1602_line1</code>
            </td>
            <td>string</td>
            <td>First boot line, up to 64 bytes without control characters</td>
          </tr>
          <tr>
            <td>
              <code>lcd1602_line2</code>
            </td>
            <td>string</td>
            <td>Second boot line, up to 64 bytes without control characters</td>
          </tr>
          <tr>
            <td>
              <code>face_pose</code>
            </td>
            <td>number array</td>
            <td>
              Head, neck, and body from −1 to 1. Send <code>[]</code> to clear.
            </td>
          </tr>
          <tr>
            <td>
              <code>continuous_timeout</code>
            </td>
            <td>integer</td>
            <td>1&ndash;1440 minutes</td>
          </tr>
          <tr>
            <td>
              <code>loading</code>
            </td>
            <td>string</td>
            <td>
              <code>progress</code> or <code>sleep_inertia</code> (boot screen; next reboot)
            </td>
          </tr>
          <tr>
            <td>
              <code>eyes_style</code>
            </td>
            <td>string</td>
            <td>
              <code>classic</code>, <code>kaomoji</code>, <code>cover</code>, <code>dots</code>,{" "}
              <code>kawaii</code>, or <code>evil</code> (OLED eyes look; immediate)
            </td>
          </tr>
          <tr>
            <td>
              <code>access_token</code>
            </td>
            <td>string</td>
            <td>
              0&ndash;64 printable ASCII, no space at either end; empty clears (disables auth)
            </td>
          </tr>
          <tr>
            <td>
              <code>link_mode</code>
            </td>
            <td>string</td>
            <td>
              <code>wifi</code> or <code>usb</code>; Connection step uses <code>usb</code> for
              USB-only; Wi-Fi mode is usually set via <code>PUT /settings/wifi</code>
            </td>
          </tr>
          <tr>
            <td>
              <code>servo_mins</code>
            </td>
            <td>integer array</td>
            <td>
              5 integers 0&ndash;180; setup AP only; requires <code>servo_maxs</code>
            </td>
          </tr>
          <tr>
            <td>
              <code>servo_maxs</code>
            </td>
            <td>integer array</td>
            <td>5 integers 0&ndash;180; setup AP only; each max &gt; min</td>
          </tr>
          <tr>
            <td>
              <code>rgb_order</code>
            </td>
            <td>string</td>
            <td>
              <code>RGB</code>, <code>RBG</code>, <code>GRB</code>, <code>GBR</code>,{" "}
              <code>BRG</code>, or <code>BGR</code>; setup AP only; default <code>GRB</code>{" "}
              (SuperMini build: <code>RGB</code>)
            </td>
          </tr>
          <tr>
            <td>
              <code>oled_rotate_180</code>
            </td>
            <td>boolean</td>
            <td>
              Setup AP only; default <code>false</code> (SuperMini build: <code>true</code>)
            </td>
          </tr>
          <tr>
            <td>
              <code>wifi_tx_power</code>
            </td>
            <td>number</td>
            <td>
              2&ndash;20 dBm in 0.5 dBm steps; applies immediately; reverts if Wi-Fi drops within 30
              s; default <code>20</code> (SuperMini build: <code>8.5</code>)
            </td>
          </tr>
        </tbody>
      </table>
      <p>
        Servo min/max, RGB LED mapping, and OLED rotation can only be set in setup AP mode.{" "}
        <code>PUT /settings/wifi</code> takes a JSON array of 1&ndash;5{" "}
        <code>{'{"ssid", "password"}'}</code> objects; leave out <code>password</code> to keep a
        saved one. In setup AP mode the robot tests the first network before saving. During setup
        (credentials not saved), control APIs return <strong>503</strong>{" "}
        <code>not provisioned</code>; <code>POST /setup/servo</code>, <code>POST /setup/led</code>,{" "}
        <code>POST /setup/audio</code>, and <code>POST /setup/oled</code> stay available. Servo
        ranges, face pose, RGB mapping, and screen rotation survive factory reset and can be retuned
        in the setup wizard.
      </p>
      <p>
        <code>GET</code>/<code>PUT /settings/actions</code> — JSON object with array{" "}
        <code>actions</code> (0–16 rows). Each row: string <code>on</code> (event pattern,{" "}
        <code>*</code> wildcards), string <code>do</code> (<code>sound</code> / <code>anim</code> /{" "}
        <code>show_ip</code>), plus <code>sound</code> (<code>bell</code>/<code>click</code>) or{" "}
        <code>anim</code> (animation name); <code>show_ip</code> takes no param.{" "}
        <code>POST /actions/test</code> body <code>{'{"type":"button.click"}'}</code> runs matching
        Actions without publishing an outbound event.
      </p>
      <p>
        POST <code>/anim</code> &mdash; query param <code>name</code>:
      </p>
      <table>
        <thead>
          <tr>
            <th>Value</th>
            <th>Description</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <code>none</code>
            </td>
            <td>Idle pose</td>
          </tr>
          <tr>
            <td>
              <code>typing</code>
            </td>
            <td>Typing gesture</td>
          </tr>
          <tr>
            <td>
              <code>reading</code>
            </td>
            <td>Reading gesture</td>
          </tr>
          <tr>
            <td>
              <code>thinking</code>
            </td>
            <td>Thinking gesture</td>
          </tr>
          <tr>
            <td>
              <code>talking</code>
            </td>
            <td>
              Speaking gesture; soft torso shifts (audio-reactive during <code>/play</code>)
            </td>
          </tr>
          <tr>
            <td>
              <code>listening</code>
            </td>
            <td>Face the user and nod occasionally</td>
          </tr>
          <tr>
            <td>
              <code>waiting</code>
            </td>
            <td>Look around and tap the desk</td>
          </tr>
          <tr>
            <td>
              <code>ring</code>
            </td>
            <td>One-shot bell gesture</td>
          </tr>
          <tr>
            <td>
              <code>welcome</code>
            </td>
            <td>One-shot hello gesture</td>
          </tr>
          <tr>
            <td>
              <code>attention</code>
            </td>
            <td>Input-request gesture + audio</td>
          </tr>
          <tr>
            <td>
              <code>error</code>
            </td>
            <td>Obstacle gesture + audio</td>
          </tr>
          <tr>
            <td>
              <code>abort</code>
            </td>
            <td>Abort gesture + audio</td>
          </tr>
          <tr>
            <td>
              <code>dead</code>
            </td>
            <td>Out-of-power: dead.wav, then X X</td>
          </tr>
          <tr>
            <td>
              <code>wakeup</code>
            </td>
            <td>One-shot sleep-inertia wake</td>
          </tr>
          <tr>
            <td>
              <code>sleep</code>
            </td>
            <td>Close eyes and sleep</td>
          </tr>
        </tbody>
      </table>
      <p>
        POST <code>/play</code> or <code>{"/play/{name}"}</code> &mdash; body: 16-bit mono PCM WAV
        at 22050 Hz. <code>name</code> runs while the clip plays:
      </p>
      <table>
        <thead>
          <tr>
            <th>Value</th>
            <th>Description</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <code>talking</code>
            </td>
            <td>Default; motion follows speech energy</td>
          </tr>
          <tr>
            <td>
              <code>typing</code>
            </td>
            <td>Typing gesture</td>
          </tr>
          <tr>
            <td>
              <code>reading</code>
            </td>
            <td>Reading gesture</td>
          </tr>
          <tr>
            <td>
              <code>thinking</code>
            </td>
            <td>Thinking gesture</td>
          </tr>
          <tr>
            <td>
              <code>waiting</code>
            </td>
            <td>Look around and tap the desk</td>
          </tr>
          <tr>
            <td>
              <code>none</code>
            </td>
            <td>Idle pose</td>
          </tr>
        </tbody>
      </table>
      <p>
        POST <code>/test/servo</code> &mdash; JSON body fields:
      </p>
      <table>
        <thead>
          <tr>
            <th>Field</th>
            <th>Type</th>
            <th>Range</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <code>index</code>
            </td>
            <td>integer</td>
            <td>0&ndash;4</td>
          </tr>
          <tr>
            <td>
              <code>angle</code>
            </td>
            <td>number</td>
            <td>0&ndash;180</td>
          </tr>
        </tbody>
      </table>
      <p>
        POST <code>/setup/servo</code> &mdash; setup AP only, ~25&deg;/s, no safe-range clamp. JSON
        body fields:
      </p>
      <table>
        <thead>
          <tr>
            <th>Field</th>
            <th>Type</th>
            <th>Range</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <code>all</code>
            </td>
            <td>integer</td>
            <td>
              <code>90</code> (move every joint to 90&deg;)
            </td>
          </tr>
          <tr>
            <td>
              <code>index</code>
            </td>
            <td>integer</td>
            <td>
              0&ndash;4 (required with <code>angle</code> when <code>all</code> is omitted)
            </td>
          </tr>
          <tr>
            <td>
              <code>angle</code>
            </td>
            <td>number</td>
            <td>0&ndash;180</td>
          </tr>
        </tbody>
      </table>
      <p>
        POST <code>/servo/calibrate</code> &mdash; ~25&deg;/s, no safe-range clamp. Pauses
        animations until <code>end</code>, <code>PUT /settings/servo</code>, or 2 minutes without a
        move. JSON body fields:
      </p>
      <table>
        <thead>
          <tr>
            <th>Field</th>
            <th>Type</th>
            <th>Range</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <code>index</code>
            </td>
            <td>integer</td>
            <td>
              0&ndash;4 (required with <code>angle</code> when <code>end</code> is omitted)
            </td>
          </tr>
          <tr>
            <td>
              <code>angle</code>
            </td>
            <td>number</td>
            <td>0&ndash;180</td>
          </tr>
          <tr>
            <td>
              <code>end</code>
            </td>
            <td>boolean</td>
            <td>
              <code>true</code> (close the session without saving)
            </td>
          </tr>
        </tbody>
      </table>
      <p>
        PUT <code>/settings/servo</code> &mdash; saves one joint&apos;s range; other joints keep
        theirs. JSON body fields:
      </p>
      <table>
        <thead>
          <tr>
            <th>Field</th>
            <th>Type</th>
            <th>Range</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <code>index</code>
            </td>
            <td>integer</td>
            <td>0&ndash;4 (head, neck, left, right, body)</td>
          </tr>
          <tr>
            <td>
              <code>min</code>
            </td>
            <td>integer</td>
            <td>
              0&ndash;180, below <code>max</code>
            </td>
          </tr>
          <tr>
            <td>
              <code>max</code>
            </td>
            <td>integer</td>
            <td>
              0&ndash;180, above <code>min</code>
            </td>
          </tr>
        </tbody>
      </table>
      <p>
        POST <code>/setup/led</code> &mdash; setup AP only, no Wi-Fi gate. Lights a logical color or
        one WS2812 <em>wire</em> byte. An empty body releases the hold. JSON body fields:
      </p>
      <table>
        <thead>
          <tr>
            <th>Field</th>
            <th>Type</th>
            <th>Range</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <code>color</code>
            </td>
            <td>string</td>
            <td>
              <code>R</code>, <code>G</code>, or <code>B</code> (logical; uses saved or{" "}
              <code>rgb_order</code>)
            </td>
          </tr>
          <tr>
            <td>
              <code>rgb_order</code>
            </td>
            <td>string</td>
            <td>
              <code>RGB</code>, <code>RBG</code>, <code>GRB</code>, <code>GBR</code>,{" "}
              <code>BRG</code>, or <code>BGR</code> (optional with <code>color</code>)
            </td>
          </tr>
          <tr>
            <td>
              <code>byte</code>
            </td>
            <td>integer</td>
            <td>
              <code>0</code>, <code>1</code>, or <code>2</code>
            </td>
          </tr>
        </tbody>
      </table>
      <p>
        POST <code>/setup/audio</code> &mdash; setup AP only, no Wi-Fi gate. Plays{" "}
        <code>welcome.wav</code> from LittleFS. No body.
      </p>
      <p>
        POST <code>/setup/oled</code> &mdash; setup AP only, no Wi-Fi gate. Preview OLED rotation
        and draw <code>THIS WAY UP</code>. An empty body restores the provisioning screen. JSON body
        fields:
      </p>
      <table>
        <thead>
          <tr>
            <th>Field</th>
            <th>Type</th>
            <th>Range</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <code>rotate_180</code>
            </td>
            <td>boolean</td>
            <td>Leave out to restore provisioning text</td>
          </tr>
        </tbody>
      </table>
    </section>
  );
}
