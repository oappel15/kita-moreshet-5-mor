/* Kita · מורשת כיתה ה׳ · כפתורי הדפסה לדפי העבודה */
(function(){
  function clean(){document.body.classList.remove("print-one");document.querySelectorAll(".sheet.printing").forEach(function(s){s.classList.remove("printing");});}
  window.addEventListener("afterprint",clean);
  document.querySelectorAll("[data-print-all]").forEach(function(b){
    b.addEventListener("click",function(){clean();window.print();});
  });
  document.querySelectorAll("[data-print-sheet]").forEach(function(b){
    b.addEventListener("click",function(){
      var s=document.getElementById(b.getAttribute("data-print-sheet"));
      if(!s) return;
      clean();document.body.classList.add("print-one");s.classList.add("printing");
      window.print();
    });
  });
})();
