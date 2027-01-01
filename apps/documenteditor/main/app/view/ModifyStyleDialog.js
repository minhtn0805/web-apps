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
 *  ModifyStyleDialog.js
 *
 *  Edits all the main properties of a paragraph or character style.
 *  Works with a copy of the style (Asc.asc_docs_api.asc_GetStyleEditor), the document is changed by OK only.
 *
 */
define([
    'text!documenteditor/main/app/template/ModifyStyleDialog.template',
    'common/main/lib/view/AdvancedSettingsWindow'
], function (contentTemplate) { 'use strict';

    DE.Views.ModifyStyleDialog = Common.Views.AdvancedSettingsWindow.extend(_.extend({
        options: {
            contentWidth: 520,
            separator: false,
            id: 'window-modify-style'
        },

        initialize : function(options) {
            _.extend(this.options, {
                title: this.textTitle,
                contentStyle: 'padding: 10px 5px;',
                contentTemplate: _.template(contentTemplate)({scope: this})
            }, options);

            this.api        = options.api;
            this.style      = options.styleEditor;
            this.fontStore  = options.fontStore;
            this.translationTable = options.translationTable || {};
            this.spinners   = [];
            this._fontRequest = 0;
            this._noApply   = true;

            Common.Views.AdvancedSettingsWindow.prototype.initialize.call(this, this.options);
        },

        render: function() {
            Common.Views.AdvancedSettingsWindow.prototype.render.call(this);
            var me = this;

            this.inputName = new Common.UI.InputField({
                el          : $('#modify-style-name'),
                allowBlank  : false,
                blankError  : this.txtEmpty,
                style       : 'width: 100%;',
                validateOnBlur: false,
                validation  : function(value) {
                    value = value.trim();
                    if (value === '')
                        return me.txtEmpty;
                    return me.style.is_NameFree(value) ? true : me.txtNameExists;
                }
            });

            this.inputType = new Common.UI.InputField({
                el          : $('#modify-style-type'),
                style       : 'width: 100%;',
                disabled    : true
            });

            this.cmbBasedOn = new Common.UI.ComboBox({
                el          : $('#modify-style-based-on'),
                cls         : 'input-group-nr',
                style       : 'width: 100%;',
                menuStyle   : 'min-width: 100%; max-height: 210px;',
                editable    : false,
                scrollAlwaysVisible: true,
                takeFocusOnClose: true,
                ariaLabel   : this.textBasedOn
            }).on('selected', function(combo, record) {
                me.style.put_BasedOn(record.value === -1 ? null : record.value);
                me.updateControls();
            });

            this.cmbNext = new Common.UI.ComboBox({
                el          : $('#modify-style-next'),
                cls         : 'input-group-nr',
                style       : 'width: 100%;',
                menuStyle   : 'min-width: 100%; max-height: 210px;',
                editable    : false,
                scrollAlwaysVisible: true,
                takeFocusOnClose: true,
                ariaLabel   : this.textNext
            }).on('selected', function(combo, record) {
                me.style.put_Next(record.value);
                me.updateDescription();
            });

            this.cmbFonts = new Common.UI.ComboBoxFonts({
                el          : $('#modify-style-font'),
                cls         : 'input-group-nr',
                style       : 'width: 180px;',
                menuCls     : 'scrollable-menu',
                menuStyle   : 'min-width: 100%; max-height: 270px;',
                store       : new Common.Collections.Fonts(),
                recent      : 0,
                hint        : this.tipFontName,
                takeFocusOnClose: true
            }).on('selected', _.bind(this.onFontSelect, this));

            this.cmbFontSize = new Common.UI.ComboBox({
                el          : $('#modify-style-font-size'),
                cls         : 'input-group-nr',
                style       : 'width: 60px;',
                menuCls     : 'scrollable-menu',
                menuStyle   : 'min-width: 60px; max-height: 270px;',
                hint        : this.tipFontSize,
                data        : _.map([8, 9, 10, 11, 12, 13, 14, 16, 18, 20, 22, 24, 26, 28, 36, 48, 72, 96], function(size) {
                    return {value: size, displayValue: size.toString()};
                }),
                takeFocusOnClose: true
            });
            this.cmbFontSize.on('selected', _.bind(this.onFontSizeSelect, this));
            this.cmbFontSize.on('changed:before', _.bind(this.onFontSizeChanged, this));

            this.btnBold = this.createToggle('#modify-style-bold', 'btn-bold', this.textBold, function(pressed) {
                me.style.put_Bold(pressed);
            });
            this.btnItalic = this.createToggle('#modify-style-italic', 'btn-italic', this.textItalic, function(pressed) {
                me.style.put_Italic(pressed);
            });
            this.btnUnderline = this.createToggle('#modify-style-underline', 'btn-underline', this.textUnderline, function(pressed) {
                me.style.put_Underline(pressed);
            });

            this.btnColor = new Common.UI.ButtonColored({
                parentEl    : $('#modify-style-color'),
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
                me.style.put_Color(Common.Utils.ThemeColor.getRgbColor(color));
                me.updatePreview();
            });
            this.btnColor.on('auto:select', function() {
                var color = new Asc.asc_CColor();
                color.put_auto(true);
                me.style.put_Color(color);
                me.updatePreview();
            });

            this.btnsAlign = _.map([
                {el: '#modify-style-align-left',   icon: 'btn-align-left',   hint: this.textAlignLeft,   value: c_paragraphTextAlignment.LEFT},
                {el: '#modify-style-align-center', icon: 'btn-align-center', hint: this.textAlignCenter, value: c_paragraphTextAlignment.CENTERED},
                {el: '#modify-style-align-right',  icon: 'btn-align-right',  hint: this.textAlignRight,  value: c_paragraphTextAlignment.RIGHT},
                {el: '#modify-style-align-just',   icon: 'btn-align-just',   hint: this.textAlignJust,   value: c_paragraphTextAlignment.JUSTIFIED}
            ], function(item) {
                var btn = new Common.UI.Button({
                    parentEl    : $(item.el),
                    cls         : 'btn-toolbar',
                    iconCls     : 'toolbar__icon ' + item.icon,
                    enableToggle: true,
                    allowDepress: false,
                    toggleGroup : 'modify-style-align',
                    hint        : item.hint
                });
                btn.alignValue = item.value;
                btn.on('click', function() {
                    me.applyParagraphProps(function(props) {
                        props.put_Jc(item.value);
                    });
                });
                return btn;
            });

            this.btnLineSpace = new Common.UI.Button({
                parentEl    : $('#modify-style-line-space'),
                cls         : 'btn-toolbar',
                iconCls     : 'toolbar__icon btn-linespace',
                hint        : this.textLineSpacing,
                menu        : new Common.UI.Menu({
                    style: 'min-width: 60px;',
                    additionalAlign: this.menuAddAlign,
                    items: _.map([1, 1.15, 1.5, 2, 2.5, 3], function(value) {
                        return {caption: value.toFixed(2).replace(/0$/, ''), value: value, checkable: true, toggleGroup: 'modify-style-linesize'};
                    })
                }),
                takeFocusOnClose: true
            });
            this.btnLineSpace.menu.on('item:click', function(menu, item) {
                me.applyParagraphProps(function(props) {
                    props.get_Spacing().put_Line(item.value);
                    props.get_Spacing().put_LineRule(c_paragraphLinerule.LINERULE_AUTO);
                });
            });

            this.btnDecOffset = new Common.UI.Button({
                parentEl    : $('#modify-style-dec-offset'),
                cls         : 'btn-toolbar',
                iconCls     : 'toolbar__icon btn-decoffset',
                hint        : this.textDecIndent
            }).on('click', _.bind(this.onIndent, this, -1));

            this.btnIncOffset = new Common.UI.Button({
                parentEl    : $('#modify-style-inc-offset'),
                cls         : 'btn-toolbar',
                iconCls     : 'toolbar__icon btn-incoffset',
                hint        : this.textIncIndent
            }).on('click', _.bind(this.onIndent, this, 1));

            this.numBefore = this.createSpacing('#modify-style-before', this.textBefore, 'put_Before');
            this.numAfter  = this.createSpacing('#modify-style-after', this.textAfter, 'put_After');

            this.chGallery = new Common.UI.CheckBox({
                el          : $('#modify-style-gallery'),
                labelText   : this.textGallery
            }).on('change', function(field) {
                me.style.put_QFormat(field.getValue() === 'checked');
            });

            this.btnFormat = new Common.UI.Button({
                parentEl    : $('#modify-style-format'),
                cls         : 'btn-text-menu-default',
                caption     : this.textFormat,
                style       : 'width: 142px;',
                menu        : new Common.UI.Menu({
                    style: 'min-width: 142px;',
                    additionalAlign: this.menuAddAlign,
                    items: [
                        // value is an index of the tab in the paragraph settings
                        {caption: this.textFontEffects, value: 3},
                        {caption: this.textIndents,     value: 0},
                        {caption: this.textFlow,        value: 1},
                        {caption: this.textTabs,        value: 4},
                        {caption: this.textBorders,     value: 2},
                        {caption: this.textPaddings,    value: 5}
                    ]
                }),
                takeFocusOnClose: true
            });
            this.btnFormat.menu.on('item:click', _.bind(this.onFormat, this));

            this.descriptionEl = $('#modify-style-description');

            this.initEnterInFields();
            this.afterRender();
        },

        createToggle: function(el, icon, hint, handler) {
            var me = this;
            return new Common.UI.Button({
                parentEl    : $(el),
                cls         : 'btn-toolbar',
                iconCls     : 'toolbar__icon ' + icon,
                enableToggle: true,
                hint        : hint
            }).on('click', function(btn) {
                handler(btn.pressed);
                me.updatePreview();
            });
        },

        createSpacing: function(el, label, setter) {
            var me = this,
                isPt = Common.Utils.Metric.getCurrentMetric() === Common.Utils.Metric.c_MetricUnits.pt;
            var spinner = new Common.UI.MetricSpinner({
                el          : $(el),
                step        : isPt ? 1 : 0.1,
                width       : 80,
                defaultUnit : Common.Utils.Metric.getCurrentMetricName(),
                value       : '',
                maxValue    : Common.Utils.Metric.fnRecalcFromMM(558.8),
                minValue    : 0,
                allowAuto   : true,
                autoText    : this.txtAuto,
                ariaLabel   : label
            });
            spinner.on('change', function(field) {
                if (me._noApply) return;
                var value = field.getNumberValue();
                me.applyParagraphProps(function(props) {
                    props.get_Spacing()[setter](value < 0 ? -1 : Common.Utils.Metric.fnRecalcToMM(value));
                });
            });
            this.spinners.push(spinner);
            return spinner;
        },

        getFocusedComponents: function() {
            return [this.inputName, this.cmbBasedOn, this.cmbNext, this.cmbFonts, this.cmbFontSize, this.btnBold, this.btnItalic, this.btnUnderline, this.btnColor]
                .concat(this.btnsAlign)
                .concat([this.btnLineSpace, this.btnDecOffset, this.btnIncOffset, this.numBefore, this.numAfter, this.chGallery, this.btnFormat])
                .concat(this.getFooterButtons());
        },

        getDefaultFocusableComponent: function() {
            return this.style.can_Rename() ? this.inputName : this.cmbFonts;
        },

        getDisplayName: function(name) {
            return this.translationTable[name] || name;
        },

        getStylesData: function(names) {
            var me = this;
            return _.map(names, function(name) {
                return {value: name, displayValue: me.getDisplayName(name)};
            }).sort(function(a, b) {
                return a.displayValue.localeCompare(b.displayValue);
            });
        },

        afterRender: function() {
            var isParagraph = this.style.is_ParagraphStyle();

            this.cmbFonts.fillFonts(this.fontStore);
            this.colorPicker.updateColors(Common.Utils.ThemeColor.getEffectColors(), Common.Utils.ThemeColor.getStandartColors());

            this.inputName.setValue(this.style.can_Rename() ? this.style.get_Name() : this.getDisplayName(this.style.get_Name()));
            this.inputName.setDisabled(!this.style.can_Rename());
            this.inputType.setValue(isParagraph ? this.textParagraph : this.textCharacter);

            var basedOn = this.style.get_BasedOn();
            this.cmbBasedOn.setData([{value: -1, displayValue: this.textNoStyle}].concat(this.getStylesData(this.style.get_BasedOnList())));
            this.cmbBasedOn.setValue(basedOn === null ? -1 : basedOn);
            this.cmbBasedOn.setDisabled(!this.style.can_ChangeBasedOn());

            if (isParagraph) {
                this.cmbNext.setData(this.getStylesData(this.style.get_NextList()));
                this.cmbNext.setValue(this.style.get_Next());
            }

            this.chGallery.setValue(this.style.get_QFormat(), true);

            _.each([this.cmbNext, this.btnLineSpace, this.btnDecOffset, this.btnIncOffset, this.numBefore, this.numAfter].concat(this.btnsAlign), function(item) {
                item.setDisabled(!isParagraph);
            });
            if (!isParagraph) {
                _.each(this.btnFormat.menu.items, function(item) {
                    item.setVisible(item.value === 3);
                });
            }

            this.updateControls();
        },

        updateControls: function() {
            this._noApply = true;

            var textPr = this.style.get_TextPr(),
                font = textPr.get_FontFamily(),
                rec = this.fontStore.findWhere({name: font});
            rec ? this.cmbFonts.selectRecord(rec) : this.cmbFonts.setRawValue(font || '');
            this._fontSize = textPr.get_FontSize();
            this.cmbFontSize.setValue(this._fontSize, this._fontSize !== undefined ? this._fontSize.toString() : '');
            this.btnBold.toggle(textPr.get_Bold() === true, true);
            this.btnItalic.toggle(textPr.get_Italic() === true, true);
            this.btnUnderline.toggle(textPr.get_Underline() === true, true);
            this.updateColor(textPr.get_Color());

            if (this.style.is_ParagraphStyle()) {
                var props = this.style.get_ParagraphProps(),
                    spacing = props.get_Spacing(),
                    jc = props.get_Jc();
                _.each(this.btnsAlign, function(btn) {
                    btn.toggle(btn.alignValue === jc, true);
                });
                var isAuto = spacing.get_LineRule() === c_paragraphLinerule.LINERULE_AUTO;
                _.each(this.btnLineSpace.menu.items, function(item) {
                    item.setChecked(isAuto && Math.abs(item.value - spacing.get_Line()) < 0.01, true);
                });
                this.setSpacingValue(this.numBefore, spacing.get_Before());
                this.setSpacingValue(this.numAfter, spacing.get_After());
                this.btnDecOffset.setDisabled(!(props.get_Ind().get_Left() > 0));
            }

            this._noApply = false;
            this.updatePreview();
        },

        setSpacingValue: function(spinner, value) {
            spinner.setValue(value === null || value === undefined ? '' : (value < 0 ? -1 : Common.Utils.Metric.fnRecalcFromMM(value)), true);
        },

        updateColor: function(color) {
            var value;
            if (!color || color.get_auto()) {
                this.btnColor.setAutoColor(true);
                this.btnColor.setColor('000000');
                this.colorPicker.clearSelection();
                return;
            }

            value = Common.Utils.ThemeColor.getHexColor(color.get_r(), color.get_g(), color.get_b());
            if (color.get_type() === Asc.c_oAscColor.COLOR_TYPE_SCHEME)
                value = {color: value, effectValue: color.get_value()};

            this.btnColor.setAutoColor(false);
            this.btnColor.setColor(value);
            Common.Utils.ThemeColor.selectPickerColorByEffect(value, this.colorPicker);
        },

        updatePreview: function() {
            var repeat = function(text, count) {
                return new Array(count + 1).join(text + ' ');
            };
            this.style.drawPreview('modify-style-preview', repeat(this.textPrevParagraph, 8), repeat(this.textSample, 12), repeat(this.textNextParagraph, 8));
            this.updateDescription();
        },

        updateDescription: function() {
            var me = this,
                metric = Common.Utils.Metric,
                arr = [],
                toLength = function(mm) {
                    return parseFloat(metric.fnRecalcFromMM(mm).toFixed(2)) + ' ' + metric.getCurrentMetricName();
                },
                toPt = function(mm) {
                    return parseFloat((mm * 72 / 25.4).toFixed(1)) + ' ' + metric.getMetricName(metric.c_MetricUnits.pt);
                },
                onOff = function(text, value) {
                    return value ? text : me.textNot.replace('%1', text);
                };

            _.each(this.style.get_OwnProps(), function(prop) {
                var value = prop.value,
                    text;
                switch (prop.type) {
                    case 'font':        text = me.textFont + ': ' + value; break;
                    case 'size':        text = value + ' ' + metric.getMetricName(metric.c_MetricUnits.pt); break;
                    case 'bold':        text = onOff(me.textBold, value); break;
                    case 'italic':      text = onOff(me.textItalic, value); break;
                    case 'underline':   text = onOff(me.textUnderline, value); break;
                    case 'strikeout':   text = onOff(me.textStrikeout, value); break;
                    case 'dstrikeout':  text = onOff(me.textDStrikeout, value); break;
                    case 'smallcaps':   text = onOff(me.textSmallCaps, value); break;
                    case 'caps':        text = onOff(me.textAllCaps, value); break;
                    case 'vertalign':   text = value === 1 ? me.textSuperscript : (value === 2 ? me.textSubscript : me.textBaseline); break;
                    case 'color':
                        text = me.textColor + ': ' + (value.get_auto() ? me.txtAuto : '#' + Common.Utils.ThemeColor.getHexColor(value.get_r(), value.get_g(), value.get_b()).toUpperCase());
                        break;
                    case 'spacing':     text = me.textCharSpacing + ': ' + toPt(value); break;
                    case 'position':    text = me.textPosition + ': ' + toPt(value); break;
                    case 'align':
                        text = value === c_paragraphTextAlignment.CENTERED ? me.textAlignCenter : value === c_paragraphTextAlignment.RIGHT ? me.textAlignRight :
                               value === c_paragraphTextAlignment.JUSTIFIED ? me.textAlignJust : me.textAlignLeft;
                        break;
                    case 'left':        text = me.textIndentLeft + ': ' + toLength(value); break;
                    case 'right':       text = me.textIndentRight + ': ' + toLength(value); break;
                    case 'firstline':
                        text = (value < 0 ? me.textHanging : me.textFirstLine) + ': ' + toLength(Math.abs(value));
                        break;
                    case 'line':
                        text = me.textLineSpacing + ': ' + (prop.rule === c_paragraphLinerule.LINERULE_AUTO ? parseFloat(value.toFixed(2)) :
                            (prop.rule === c_paragraphLinerule.LINERULE_LEAST ? me.textAtLeast : me.textExactly) + ' ' + toPt(value));
                        break;
                    case 'before':      text = me.textBefore + ' ' + (value < 0 ? me.txtAuto : toPt(value)); break;
                    case 'after':       text = me.textAfter + ' ' + (value < 0 ? me.txtAuto : toPt(value)); break;
                    case 'contextual':  text = onOff(me.textContextual, value); break;
                    case 'keepnext':    text = onOff(me.textKeepNext, value); break;
                    case 'keeplines':   text = onOff(me.textKeepLines, value); break;
                    case 'pagebreak':   text = onOff(me.textPageBreak, value); break;
                    case 'widow':       text = onOff(me.textWidow, value); break;
                    case 'borders':     text = me.textBorders; break;
                    case 'shade':       text = onOff(me.textShade, value); break;
                    case 'tabs':        text = me.textTabs; break;
                    case 'numbering':   text = me.textNumbering; break;
                    case 'outline':     text = me.textOutline + ': ' + (value > 8 ? me.textBodyText : value + 1); break;
                }
                text && arr.push(text);
            });

            var head = [],
                basedOn = this.style.get_BasedOn();
            head.push(this.textBasedOn + ': ' + (basedOn === null ? this.textNoStyle : this.getDisplayName(basedOn)));
            if (this.style.is_ParagraphStyle() && this.style.get_Next() !== this.style.get_Name())
                head.push(this.textNext + ': ' + this.getDisplayName(this.style.get_Next()));
            this.descriptionEl.text((arr.length ? arr.join(', ') + '. ' : '') + head.join(', '));
        },

        applyParagraphProps: function(fn) {
            var props = new Asc.asc_CParagraphProperty();
            props.put_SuppressLineNumbers(undefined);
            fn(props);
            this.style.put_ParagraphProps(props);
            this.updateControls();
        },

        onFontSelect: function(combo, record) {
            var me = this,
                name = record.name,
                request = ++this._fontRequest;
            this.style.put_FontFamily(name);
            // the font can be absent in the document
            this.api.asc_LoadStyleFont(name, function() {
                if (request === me._fontRequest && me.isVisible())
                    me.updatePreview();
            });
        },

        onFontSizeSelect: function(combo, record) {
            this._fontSize = record.value;
            this.style.put_FontSize(record.value);
            this.updatePreview();
        },

        onFontSizeChanged: function(combo, record, e) {
            var value = /^\+?(\d*(\.|,)?\d+)$|^\+?(\d+(\.|,)?\d*)$/.exec(record.value);
            if (!value) {
                value = this._fontSize;
            } else {
                value = Common.Utils.String.parseFloat(record.value);
                value = Math.max(1, Math.min(300, Math.floor(value * 2 + 0.4) / 2));
            }
            if (value !== undefined) {
                combo.setRawValue(value.toString());
                this.onFontSizeSelect(combo, {value: value});
            }
            e && e.preventDefault && e.preventDefault();
            return false;
        },

        onIndent: function(direction) {
            var step = 12.7,
                left = this.style.get_ParagraphProps().get_Ind().get_Left() || 0;
            // move to the nearest multiple of the step
            left = direction > 0 ? (Math.floor(left / step + 0.001) + 1) * step : Math.max(0, (Math.ceil(left / step - 0.001) - 1) * step);
            this.applyParagraphProps(function(props) {
                props.get_Ind().put_Left(left);
            });
        },

        onFormat: function(menu, item) {
            var me = this;
            var win = new DE.Views.ParagraphSettingsAdvanced({
                tableStylerRows: 2,
                tableStylerColumns: 1,
                paragraphProps: this.style.get_ParagraphProps(),
                borderProps: this.borderProps,
                isChart: false,
                isSmartArtInternal: false,
                api: this.api,
                handler: function(result, value) {
                    if (result === 'ok') {
                        me.borderProps = value.borderProps;
                        // the class has false by default, so pass the real value
                        value.paragraphProps.put_SuppressLineNumbers(win.chLineNumbers.getValue() === 'checked');
                        me.style.put_ParagraphProps(value.paragraphProps);
                        me.updateControls();
                    }
                }
            });
            win.on('close', function() {
                me.btnFormat.focus();
            });
            win.show();
            if (!this.style.is_ParagraphStyle()) {
                _.each(win.btnsCategory, function(btn, index) {
                    btn.setVisible(index === 3);
                });
            }
            win.setActiveCategory(item.value);
        },

        getSettings: function() {
            if (this.style.can_Rename())
                this.style.put_Name(this.inputName.getValue().trim());
            return this.style;
        },

        checkName: function() {
            if (!this.style.can_Rename() || this.inputName.checkValidate() === true)
                return true;
            this.inputName.focus();
            return false;
        },

        onDlgBtnClick: function(event) {
            var state = event.currentTarget.attributes['result'].value;
            if (state === 'ok' && !this.checkName())
                return;
            Common.Views.AdvancedSettingsWindow.prototype.onDlgBtnClick.call(this, event);
        },

        // Enter in a field with a just typed value accepts the value, the next Enter closes the dialog
        initEnterInFields: function() {
            var me = this,
                selector = '#modify-style-font input, #modify-style-font-size input, #modify-style-before input, #modify-style-after input';
            this.$window.on('focusin', selector, function(e) {
                me._focusedValue = e.target.value;
            });
            this.$window[0].addEventListener('keydown', function(e) {
                if (e.keyCode !== Common.UI.Keys.RETURN || !$(e.target).is(selector) || e.target.value === me._focusedValue) return;
                me._acceptValue = true;
                setTimeout(function() {
                    me._acceptValue = false;
                    me.isVisible() && e.target.focus();
                }, 0);
            }, true);
        },

        onPrimary: function() {
            if (this._acceptValue || !this.checkName())
                return false;
            return Common.Views.AdvancedSettingsWindow.prototype.onPrimary.call(this);
        },

        textTitle:          'Modify Style',
        textName:           'Name',
        textType:           'Style type',
        textBasedOn:        'Style based on',
        textNext:           'Style for following paragraph',
        textFormatting:     'Formatting',
        textParagraph:      'Paragraph',
        textCharacter:      'Character',
        textNoStyle:        '(no style)',
        textFont:           'Font',
        tipFontName:        'Font',
        tipFontSize:        'Font size',
        textBold:           'Bold',
        textItalic:         'Italic',
        textUnderline:      'Underline',
        textStrikeout:      'Strikethrough',
        textDStrikeout:     'Double strikethrough',
        textSmallCaps:      'Small caps',
        textAllCaps:        'All caps',
        textSuperscript:    'Superscript',
        textSubscript:      'Subscript',
        textBaseline:       'Not superscript/subscript',
        textColor:          'Font color',
        textCharSpacing:    'Character spacing',
        textPosition:       'Position',
        textAlignLeft:      'Align left',
        textAlignCenter:    'Center',
        textAlignRight:     'Align right',
        textAlignJust:      'Justified',
        textIndentLeft:     'Left indent',
        textIndentRight:    'Right indent',
        textFirstLine:      'First line',
        textHanging:        'Hanging',
        textLineSpacing:    'Line spacing',
        textAtLeast:        'at least',
        textExactly:        'exactly',
        textBefore:         'Before',
        textAfter:          'After',
        textDecIndent:      'Decrease indent',
        textIncIndent:      'Increase indent',
        textContextual:     'Don\'t add space between paragraphs of the same style',
        textKeepNext:       'Keep with next',
        textKeepLines:      'Keep lines together',
        textPageBreak:      'Page break before',
        textWidow:          'Widow/Orphan control',
        textShade:          'Shading',
        textNumbering:      'Numbering',
        textOutline:        'Outline level',
        textBodyText:       'Body text',
        textNot:            'Not %1',
        textGallery:        'Add to the Styles gallery',
        textFormat:         'Format',
        textFontEffects:    'Font effects',
        textIndents:        'Indents and spacing',
        textFlow:           'Line and page breaks',
        textTabs:           'Tabs',
        textBorders:        'Borders and shading',
        textPaddings:       'Paddings',
        textPrevParagraph:  'Previous paragraph',
        textNextParagraph:  'Following paragraph',
        textSample:         'Sample text',
        txtAuto:            'Auto',
        txtEmpty:           'This field is required',
        txtNameExists:      'A style with this name already exists'

    }, DE.Views.ModifyStyleDialog || {}))
});
