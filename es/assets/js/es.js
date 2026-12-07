(function(){
  // Pick a box from a card -> preselect it in the waitlist form.
  document.addEventListener('click',function(e){
    var p=e.target.closest('[data-pick]'); if(!p) return;
    var sel=document.getElementById('interest');
    if(sel){var want=p.getAttribute('data-pick').toLowerCase(),i;
      for(i=0;i<sel.options.length;i++){var v=sel.options[i].value.toLowerCase();if(v&&want.indexOf(v.replace(/ box.*$/,'').replace('tamales?','tamales'))>-1){sel.selectedIndex=i;break;}}}
    setTimeout(function(){var em=document.getElementById('email');if(em)em.focus({preventScroll:true});},450);
  });
  // Keep the preview out of search engines.
  if(/onrender\.com$/.test(location.hostname)){document.querySelectorAll('meta[name="robots"]').forEach(function(m){m.setAttribute('content','noindex,nofollow');});}
})();
