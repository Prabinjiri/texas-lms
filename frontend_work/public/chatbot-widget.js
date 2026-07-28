(function() {
  if (document.getElementById('tenleads-chatbot-container')) return;
  var container = document.createElement('div');
  container.id = 'tenleads-chatbot-container';
  container.style.position = 'fixed';
  container.style.bottom = '20px';
  container.style.left = '20px';
  container.style.zIndex = '999999';
  container.style.display = 'flex';
  container.style.flexDirection = 'column';
  container.style.alignItems = 'flex-start';
  container.style.fontFamily = 'system-ui, -apple-system, sans-serif';

  var iframe = document.createElement('iframe');
  iframe.src = 'https://tenleads.com/bot';
  iframe.style.width = '380px';
  iframe.style.height = '600px';
  iframe.style.border = 'none';
  iframe.style.borderRadius = '20px';
  iframe.style.boxShadow = '0 10px 40px rgba(0,0,0,0.15)';
  iframe.style.display = 'none';
  iframe.style.marginBottom = '15px';
  iframe.style.backgroundColor = 'transparent';
  iframe.style.transition = 'all 0.3s ease-in-out';
  iframe.style.transformOrigin = 'bottom left';
  iframe.style.transform = 'scale(0.95)';
  iframe.style.opacity = '0';
  
  if (window.innerWidth < 420) {
      iframe.style.width = (window.innerWidth - 40) + 'px';
      iframe.style.height = (window.innerHeight - 120) + 'px';
  }

  var button = document.createElement('button');
  button.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: white;"><path d="m3 21 1.9-5.7a8.5 8.5 0 1 1 3.8 3.8z"/></svg>';
  button.style.width = '64px';
  button.style.height = '64px';
  button.style.borderRadius = '50%';
  button.style.backgroundColor = '#4f46e5';
  button.style.border = 'none';
  button.style.cursor = 'pointer';
  button.style.boxShadow = '0 4px 14px rgba(79, 70, 229, 0.4)';
  button.style.display = 'flex';
  button.style.alignItems = 'center';
  button.style.justifyContent = 'center';
  button.style.transition = 'all 0.2s cubic-bezier(0.68, -0.55, 0.265, 1.55)';
  
  button.onmouseover = function() { button.style.transform = 'scale(1.1)'; };
  button.onmouseout = function() { button.style.transform = 'scale(1)'; };

  var isOpen = false;
  button.onclick = function() {
    isOpen = !isOpen;
    if (isOpen) {
      tooltip.style.opacity = '0';
      setTimeout(function() { tooltip.style.display = 'none'; }, 300);
      iframe.style.display = 'block';
      setTimeout(function() {
        iframe.style.transform = 'scale(1)';
        iframe.style.opacity = '1';
      }, 10);
      button.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: white;"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';
    } else {
      iframe.style.transform = 'scale(0.95)';
      iframe.style.opacity = '0';
      setTimeout(function() { iframe.style.display = 'none'; }, 300);
      button.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: white;"><path d="m3 21 1.9-5.7a8.5 8.5 0 1 1 3.8 3.8z"/></svg>';
      tooltip.style.display = 'block';
      setTimeout(function() { tooltip.style.opacity = '1'; }, 10);
    }
  };

  var buttonWrapper = document.createElement('div');
  buttonWrapper.style.display = 'flex';
  buttonWrapper.style.alignItems = 'center';
  buttonWrapper.style.gap = '16px';
  buttonWrapper.style.position = 'relative';

  var tooltip = document.createElement('div');
  tooltip.innerHTML = 'Namaste<br/>How can I help you?';
  tooltip.style.backgroundColor = '#4f46e5';
  tooltip.style.color = 'white';
  tooltip.style.padding = '12px 18px';
  tooltip.style.borderRadius = '12px';
  tooltip.style.fontSize = '14px';
  tooltip.style.fontWeight = '500';
  tooltip.style.lineHeight = '1.4';
  tooltip.style.boxShadow = '0 4px 14px rgba(0,0,0,0.15)';
  tooltip.style.whiteSpace = 'nowrap';
  tooltip.style.position = 'relative';
  tooltip.style.transition = 'all 0.3s ease';
  
  var triangle = document.createElement('div');
  triangle.style.position = 'absolute';
  triangle.style.left = '-6px';
  triangle.style.top = '50%';
  triangle.style.transform = 'translateY(-50%)';
  triangle.style.borderTop = '6px solid transparent';
  triangle.style.borderBottom = '6px solid transparent';
  triangle.style.borderRight = '6px solid #4f46e5';
  tooltip.appendChild(triangle);

  var closeTooltip = document.createElement('div');
  closeTooltip.innerHTML = '&times;';
  closeTooltip.style.position = 'absolute';
  closeTooltip.style.top = '-8px';
  closeTooltip.style.right = '-8px';
  closeTooltip.style.backgroundColor = 'white';
  closeTooltip.style.color = '#333';
  closeTooltip.style.borderRadius = '50%';
  closeTooltip.style.width = '20px';
  closeTooltip.style.height = '20px';
  closeTooltip.style.display = 'flex';
  closeTooltip.style.alignItems = 'center';
  closeTooltip.style.justifyContent = 'center';
  closeTooltip.style.fontSize = '14px';
  closeTooltip.style.cursor = 'pointer';
  closeTooltip.style.boxShadow = '0 2px 5px rgba(0,0,0,0.2)';
  
  closeTooltip.onclick = function(e) {
    e.stopPropagation();
    tooltip.style.opacity = '0';
    setTimeout(function() { tooltip.style.display = 'none'; }, 300);
  };
  tooltip.appendChild(closeTooltip);

  buttonWrapper.appendChild(button);
  buttonWrapper.appendChild(tooltip);

  container.appendChild(iframe);
  container.appendChild(buttonWrapper);
  document.body.appendChild(container);
})();
