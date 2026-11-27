from lib import *
from selenium.webdriver.support.ui import Select

def set_value(d, css, value):
    """Works for date inputs and React-controlled inputs."""
    d.execute_script("""const e=document.querySelector(arguments[0]);
      const proto=e.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto,'value').set.call(e,arguments[1]);
      e.dispatchEvent(new Event(e.tagName==='SELECT'?'change':'input',{bubbles:true}));""", css, value)

def pick_first(d, css):
    s = d.find_element(By.CSS_SELECTOR, css)
    opts = [o for o in s.find_elements(By.TAG_NAME, "option") if o.get_attribute("value")]
    Select(s).select_by_value(opts[0].get_attribute("value")); return opts[0].text

def row_actions(row):
    out = []
    for b in row.find_elements(By.CSS_SELECTOR, "button,a"):
        out.append((b.text.strip() or b.get_attribute("title") or b.get_attribute("aria-label") or "?"))
    return out
