/*
 * Copyright (C) Ascensio System SIA, 2009-2026
 *
 * This program is a free software product. You can redistribute it and/or
 * modify it under the terms of the GNU Affero General Public License (AGPL)
 * version 3 as published by the Free Software Foundation, together with the
 * additional terms provided in the LICENSE file.
 *
 * This program is distributed WITHOUT ANY WARRANTY; without even the implied
 * warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. For
 * details, see the GNU AGPL at: https://www.gnu.org/licenses/agpl-3.0.html
 *
 * You can contact Ascensio System SIA by email at info@onlyoffice.com
 * or by postal mail at 20A-6 Ernesta Birznieka-Upisha Street, Riga,
 * LV-1050, Latvia, European Union.
 *
 * The interactive user interfaces in modified versions of the Program
 * are required to display Appropriate Legal Notices in accordance with
 * Section 5 of the GNU AGPL version 3.
 *
 * No trademark rights are granted under this License.
 *
 * All non-code elements of the Product, including illustrations,
 * icon sets, and technical writing content, are licensed under the
 * Creative Commons Attribution-ShareAlike 4.0 International License:
 * https://creativecommons.org/licenses/by-sa/4.0/legalcode
 *
 * This license applies only to such non-code elements and does not
 * modify or replace the licensing terms applicable to the Program's
 * source code, which remains licensed under the GNU Affero General
 * Public License v3.
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 */
/**
 *  FontSettingsDialog.js
 *
 *  Font, size, color, underline, effects and character spacing of the selected text in one window (Ctrl+D).
 *  Works with a copy of the text properties (Asc.asc_docs_api.asc_GetFontEditor), the document is changed by OK only,
 *  and only the properties which were changed here are applied.
 *
 */
define([
    'text!documenteditor/main/app/template/FontSettingsDialog.template',
    'common/main/lib/view/AdvancedSettingsWindow'
], function (contentTemplate) { 'use strict';

    DE.Views.FontSettingsDialog = Common.Views.AdvancedSettingsWindow.extend(_.extend({
        options: {
            contentWidth: 440,
            separator: false,
            id: 'window-font-settings'
        },

        initialize : function(options) {
            _.extend(this.options, {
                title: this.textTitle,
                contentStyle: 'padding: 10px 5px;',
                contentTemplate: _.template(contentTemplate)({scope: this})
            }, options);

            this.api        = options.api;
            this.fontEditor = options.fontEditor;
            this.fontStore  = options.fontStore;
            this._fontRequest = 0;

            Common.Views.AdvancedSettingsWindow.prototype.initialize.call(this, this.options);
        },

        render: function() {
            Common.Views.AdvancedSettingsWindow.prototype.render.call(this);
            var me = this;

            this.cmbFonts = new Common.UI.ComboBoxFonts({
                el          : $('#font-settings-font'),
                cls         : 'input-group-nr',
                style       : 'width: 100%;',
                menuCls     : 'scrollable-menu',
                menuStyle   : 'min-width: 100%; max-height: 270px;',
                store       : new Common.Collections.Fonts(),
                recent      : 0,
                hint        : this.textFont,
                takeFocusOnClose: true
            }).on('selected', _.bind(this.onFontSelect, this));

            this.cmbStyle = new Common.UI.ComboBox({
                el          : $('#font-settings-style'),
                cls         : 'input-group-nr',
                style       : 'width: 100%;',
                menuStyle   : 'min-width: 100%;',
                editable    : false,
                data        : [
                    {value: 0, displayValue: this.textRegular},
                    {value: 1, displayValue: this.textItalic},
                    {value: 2, displayValue: this.textBold},
                    {value: 3, displayValue: this.textBoldItalic}
                ],
                takeFocusOnClose: true,
                ariaLabel   : this.textStyle
            }).on('selected', function(combo, record) {
                me.fontEditor.put_Bold(record.value > 1);
                me.fontEditor.put_Italic(record.value % 2 === 1);
                me.updatePreview();
            });

            this.cmbFontSize = new Common.UI.ComboBox({
                el          : $('#font-settings-size'),
                cls         : 'input-group-nr',
                style       : 'width: 100%;',
                menuCls     : 'scrollable-menu',
                menuStyle   : 'min-width: 100%; max-height: 270px;',
                hint        : this.textSize,
                data        : _.map([8, 9, 10, 11, 12, 13, 14, 16, 18, 20, 22, 24, 26, 28, 36, 48, 72, 96], function(size) {
                    return {value: size, displayValue: size.toString()};
                }),
                takeFocusOnClose: true
            });
            this.cmbFontSize.on('selected', _.bind(this.onFontSizeSelect, this));
            this.cmbFontSize.on('changed:before', _.bind(this.onFontSizeChanged, this));

            this.btnColor = new Common.UI.ButtonColored({
                parentEl    : $('#font-settings-color'),
                cls         : 'btn-toolbar',
                iconCls     : 'toolbar__icon btn-fontcolor',
                hint        : this.textColor,
                additionalAlign: this.menuAddAlign,
                auto        : true,
                color       : '000000',
                menu        : true,
                takeFocusOnClose: true
            });
            this.btnColor.setMenu();
            this.colorPicker = this.btnColor.getPicker();
            this.btnColor.on('color:select', function(btn, color) {
                me.fontEditor.put_Color(Common.Utils.ThemeColor.getRgbColor(color));
                me.updatePreview();
            });
            this.btnColor.on('auto:select', function() {
                var color = new Asc.asc_CColor();
                color.put_auto(true);
                me.fontEditor.put_Color(color);
                me.updatePreview();
            });

            this.cmbUnderline = new Common.UI.ComboBox({
                el          : $('#font-settings-underline'),
                cls         : 'input-group-nr',
                style       : 'width: 100%;',
                menuStyle   : 'min-width: 100%;',
                editable    : false,
                data        : [
                    {value: Asc.UnderlineType.None,   displayValue: this.textNone},
                    {value: Asc.UnderlineType.Single, displayValue: this.textSingle},
                    {value: Asc.UnderlineType.Words,  displayValue: this.textWords},
                    {value: Asc.UnderlineType.Double, displayValue: this.textDouble}
                ],
                takeFocusOnClose: true,
                ariaLabel   : this.textUnderline
            }).on('selected', function(combo, record) {
                me.fontEditor.put_Underline(record.value);
                me.updatePreview();
            });

            this.effects = _.map([
                {el: '#font-settings-strike',        text: this.textStrikeout,   prop: 'Strikeout'},
                {el: '#font-settings-double-strike', text: this.textDStrikeout,  prop: 'DStrikeout'},
                {el: '#font-settings-superscript',   text: this.textSuperscript, prop: 'Superscript'},
                {el: '#font-settings-subscript',     text: this.textSubscript,   prop: 'Subscript'},
                {el: '#font-settings-small-caps',    text: this.textSmallCaps,   prop: 'SmallCaps'},
                {el: '#font-settings-all-caps',      text: this.textAllCaps,     prop: 'AllCaps'}
            ], function(item) {
                var checkbox = new Common.UI.CheckBox({
                    el          : $(item.el),
                    labelText   : item.text
                });
                checkbox.propName = item.prop;
                checkbox.on('change', function(field) {
                    me.fontEditor['put_' + item.prop](field.getValue() === 'checked');
                    me.updateEffects();
                    me.updatePreview();
                });
                return checkbox;
            });

            this.numSpacing  = this.createSpinner('#font-settings-spacing', this.textSpacing, 'put_Spacing', 0.1);
            this.numPosition = this.createSpinner('#font-settings-position', this.textPosition, 'put_Position', 1);
            // the position isn't supported in the charts
            this.$window.find('.font-settings-text-only').toggleClass('hidden', !!this.options.hidePosition);

            this.initEnterInFields();
            this.afterRender();
        },

        // the values are always in points, it's not a measurement of the page
        createSpinner: function(el, label, setter, step) {
            var me = this;
            return new Common.UI.MetricSpinner({
                el          : $(el),
                step        : step,
                width       : 100,
                defaultUnit : Common.Utils.Metric.getMetricName(Common.Utils.Metric.c_MetricUnits.pt),
                value       : '',
                maxValue    : 1584,
                minValue    : -1584,
                ariaLabel   : label
            }).on('change', function(field) {
                if (field.getValue() === '') return;
                me.fontEditor[setter](field.getNumberValue() * 25.4 / 72);
                me.updatePreview();
            });
        },

        getFocusedComponents: function() {
            return [this.cmbFonts, this.cmbStyle, this.cmbFontSize, this.btnColor, this.cmbUnderline]
                .concat(this.effects)
                .concat([this.numSpacing, this.numPosition])
                .concat(this.getFooterButtons());
        },

        getDefaultFocusableComponent: function() {
            return this.cmbFonts;
        },

        // An empty value means that the selected text has different values of the property
        afterRender: function() {
            var props = this.fontEditor;

            this.cmbFonts.fillFonts(this.fontStore);
            this.colorPicker.updateColors(Common.Utils.ThemeColor.getEffectColors(), Common.Utils.ThemeColor.getStandartColors());

            var font = props.get_FontFamily(),
                rec = this.fontStore.findWhere({name: font});
            rec ? this.cmbFonts.selectRecord(rec) : this.cmbFonts.setRawValue(font || '');

            var bold = props.get_Bold(),
                italic = props.get_Italic();
            this.cmbStyle.setValue(this.isMixed(bold) || this.isMixed(italic) ? '' : (bold ? 2 : 0) + (italic ? 1 : 0), '');

            var size = props.get_FontSize();
            this.cmbFontSize.setValue(size, this.isMixed(size) ? '' : size.toString());

            var underline = props.get_Underline();
            this.cmbUnderline.setValue(underline, this.isMixed(underline) ? '' : this.textOther);

            this.updateColor(props.get_Color());
            this.updateEffects();
            this.setSpinnerValue(this.numSpacing, props.get_Spacing());
            this.setSpinnerValue(this.numPosition, props.get_Position());
        },

        show: function() {
            Common.Views.AdvancedSettingsWindow.prototype.show.apply(this, arguments);
            this.updatePreview();
        },

        isMixed: function(value) {
            return value === undefined || value === null;
        },

        setSpinnerValue: function(spinner, value) {
            spinner.setValue(this.isMixed(value) ? '' : parseFloat((value * 72 / 25.4).toFixed(2)), true);
        },

        updateEffects: function() {
            var me = this;
            _.each(this.effects, function(checkbox) {
                var value = me.fontEditor['get_' + checkbox.propName]();
                checkbox.setValue(me.isMixed(value) ? 'indeterminate' : value, true);
            });
        },

        updateColor: function(color) {
            if (!color || color.get_auto()) {
                this.btnColor.setAutoColor(!!color);
                this.btnColor.setColor(color ? '000000' : 'transparent');
                this.colorPicker.clearSelection();
                return;
            }

            var value = Common.Utils.ThemeColor.getHexColor(color.get_r(), color.get_g(), color.get_b());
            if (color.get_type() === Asc.c_oAscColor.COLOR_TYPE_SCHEME)
                value = {color: value, effectValue: color.get_value()};

            this.btnColor.setAutoColor(false);
            this.btnColor.setColor(value);
            Common.Utils.ThemeColor.selectPickerColorByEffect(value, this.colorPicker);
        },

        updatePreview: function() {
            this.fontEditor.drawPreview('font-settings-preview', this.textSample);
        },

        onFontSelect: function(combo, record) {
            var me = this,
                request = ++this._fontRequest;
            this.fontEditor.put_FontFamily(record.name);
            // the font can be absent in the document
            this.api.asc_LoadStyleFont(record.name, function() {
                if (request === me._fontRequest && me.isVisible())
                    me.updatePreview();
            });
        },

        onFontSizeSelect: function(combo, record) {
            this.fontEditor.put_FontSize(record.value);
            this.updatePreview();
        },

        onFontSizeChanged: function(combo, record, e) {
            var value = /^\+?(\d*(\.|,)?\d+)$|^\+?(\d+(\.|,)?\d*)$/.exec(record.value);
            if (!value) {
                value = this.fontEditor.get_FontSize();
            } else {
                value = Common.Utils.String.parseFloat(record.value);
                value = Math.max(1, Math.min(300, Math.floor(value * 2 + 0.4) / 2));
            }
            combo.setRawValue(this.isMixed(value) ? '' : value.toString());
            if (!this.isMixed(value))
                this.onFontSizeSelect(combo, {value: value});
            e && e.preventDefault && e.preventDefault();
            return false;
        },

        getSettings: function() {
            return this.fontEditor;
        },

        // Enter in a field with a just typed value accepts the value, the next Enter closes the dialog
        initEnterInFields: function() {
            var me = this,
                selector = '#font-settings-font input, #font-settings-size input, #font-settings-spacing input, #font-settings-position input';
            this.$window.on('focusin', selector, function(e) {
                me._focusedValue = e.target.value;
            });
            this.$window[0].addEventListener('keydown', function(e) {
                if (e.keyCode !== Common.UI.Keys.RETURN || !$(e.target).is(selector) || e.target.value === me._focusedValue) return;
                me._acceptValue = true;
                setTimeout(function() {
                    me._acceptValue = false;
                    me._focusedValue = e.target.value;
                    me.isVisible() && e.target.focus();
                }, 0);
            }, true);
        },

        onPrimary: function() {
            if (this._acceptValue)
                return false;
            return Common.Views.AdvancedSettingsWindow.prototype.onPrimary.call(this);
        },

        textTitle:         'Font',
        textFont:          'Font',
        textStyle:         'Font style',
        textRegular:       'Regular',
        textItalic:        'Italic',
        textBold:          'Bold',
        textBoldItalic:    'Bold italic',
        textSize:          'Size',
        textColor:         'Font color',
        textUnderline:     'Underline',
        textNone:          'None',
        textSingle:        'Single',
        textWords:         'Words only',
        textDouble:        'Double',
        textOther:         'Other',
        textEffects:       'Effects',
        textStrikeout:     'Strikethrough',
        textDStrikeout:    'Double strikethrough',
        textSuperscript:   'Superscript',
        textSubscript:     'Subscript',
        textSmallCaps:     'Small caps',
        textAllCaps:       'All caps',
        textCharSpacing:   'Character spacing',
        textSpacing:       'Spacing',
        textPosition:      'Position',
        textPreview:       'Preview',
        textSample:        'The quick brown fox jumps over the lazy dog'

    }, DE.Views.FontSettingsDialog || {}))
});
